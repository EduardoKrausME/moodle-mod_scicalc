// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

/**
 * solver.js
 *
 * @package   mod_scicalc
 * @copyright 2026 Eduardo Kraus {@link https://eduardokraus.com}
 * @license   http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

define(["mod_scicalc/symbolic"], function (s) {
    "use strict";

    const eq = (a, b) => s.format(a) + " = " + s.format(b);
    const op = s.operate;
    const count = (a, variable) => a.kind === "identifier" ? Number(a.name === variable) :
        a.kind === "binary" ? count(a.left, variable) + count(a.right, variable) :
            a.value ? count(a.value, variable) : 0;
    const substitute = (a, variable, value) => {
        if (a.kind === "identifier") { return a.name === variable ? value : a; }
        if (a.kind === "binary") {
            return s.binary(a.op, substitute(a.left, variable, value), substitute(a.right, variable, value));
        }
        if (a.value) { return {...a, value: substitute(a.value, variable, value)}; }
        return a;
    };

    /**
     * Isolate a single occurrence using reversible operations, recording their conditions.
     * @param {Object} left
     * @param {Object} right
     * @param {string} variable
     * @param {Array} steps
     * @param {Array} conditions
     * @returns {Array}
     */
    const isolate = (left, right, variable, steps, conditions) => {
        if (left.kind === "identifier" && left.name === variable) {
            steps.push(eq(left, right));
            return [right];
        }
        if (left.kind === "unary") {
            steps.push(eq(left.value, s.negate(right)));
            return isolate(left.value, s.negate(right), variable, steps, conditions);
        }
        if (left.kind === "call") {
            if (s.isNumber(right) && right.n < 0n) { return []; }
            s.requireCondition(conditions, right, ">=");
            const squared = op("^", right, s.rational(2n));
            steps.push(eq(left.value, squared));
            return isolate(left.value, squared, variable, steps, conditions);
        }
        if (left.kind !== "binary") { s.fail(); }
        const onLeft = s.contains(left.left, variable);
        const target = onLeft ? left.left : left.right;
        const other = s.reduce(onLeft ? left.right : left.left);
        let next;
        switch (left.op) {
            case "+":
                next = op("-", right, other);
                break;
            case "-":
                next = onLeft ? op("+", right, other) : op("-", other, right);
                break;
            case "*":
                if (s.isZero(other)) { s.fail("algebra_degenerate"); }
                s.requireCondition(conditions, other, "!=");
                next = op("/", right, other);
                break;
            case "/":
                if (onLeft) {
                    s.requireCondition(conditions, other, "!=");
                    next = op("*", right, other);
                } else {
                    if (s.isZero(other) || s.isZero(right)) { s.fail("algebra_degenerate"); }
                    s.requireCondition(conditions, other, "!=");
                    s.requireCondition(conditions, right, "!=");
                    next = op("/", other, right);
                }
                break;
            case "^":
                if (!onLeft || !s.integer(other)) { s.fail(); }
                if (other.n === 1n) {
                    next = right;
                    break;
                }
                if (other.n !== 2n) { s.fail(); }
                if (s.isNumber(right) && right.n < 0n) { return []; }
                s.requireCondition(conditions, right, ">=");
                next = s.squareRoot(right);
                if (s.isZero(next)) {
                    steps.push(eq(target, next));
                    return isolate(target, next, variable, steps, conditions);
                }
                steps.push(s.format(target) + " = ±(" + s.format(next) + ")");
                // Each branch has its own domain restrictions. To avoid combining branch-specific
                // conditions, only accept a direct variable here; expanded quadratics have a separate path.
                if (target.kind !== "identifier") { s.fail(); }
                return [next, s.negate(next)];
            default:
                s.fail();
        }
        steps.push(eq(target, next));
        return isolate(target, next, variable, steps, conditions);
    };

    const trim = coeff => {
        while (coeff.length > 1 && s.isZero(coeff[coeff.length - 1])) { coeff.pop(); }
        if (coeff.length > 3) { s.fail(); }
        return coeff;
    };
    const sum = (a, b, sign) => trim(Array.from({length: Math.max(a.length, b.length)}, (_, i) =>
        op(sign, a[i] || s.zero, b[i] || s.zero)));
    const multiply = (a, b) => {
        const result = Array(a.length + b.length - 1).fill(s.zero);
        a.forEach((x, i) => b.forEach((y, j) => result[i + j] = op("+", result[i + j], op("*", x, y))));
        return trim(result);
    };
    const coefficients = (a, variable) => {
        if (!s.contains(a, variable)) { return [s.reduce(a)]; }
        if (a.kind === "identifier") { return [s.zero, s.one]; }
        if (a.kind === "unary") { return coefficients(a.value, variable).map(s.negate); }
        if (a.kind !== "binary") { s.fail(); }
        const left = coefficients(a.left, variable);
        if (a.op === "^") {
            const power = s.reduce(a.right);
            if (!s.integer(power) || power.n < 0n || power.n > 2n) { s.fail(); }
            return power.n === 0n ? [s.one] : power.n === 1n ? left : multiply(left, left);
        }
        const right = coefficients(a.right, variable);
        if (a.op === "/") {
            if (right.length !== 1 || s.contains(a.right, variable)) { s.fail(); }
            return left.map(value => op("/", value, right[0]));
        }
        if (a.op === "*") { return multiply(left, right); }
        return sum(left, right, a.op);
    };
    const solvePolynomial = (a, b, variable, steps, conditions) => {
        const coeff = sum(coefficients(a, variable), coefficients(b, variable), "-");
        const [c, m = s.zero, q = s.zero] = coeff;
        const v = s.id(variable);
        const expression = op("+", op("+", op("*", q, op("^", v, s.rational(2n))), op("*", m, v)), c);
        steps.push(eq(expression, s.zero));
        if (coeff.length === 1) {
            if (s.isZero(c)) { return {status: "infinite", roots: []}; }
            if (s.isNumber(c)) { return {status: "none", roots: []}; }
            s.fail("algebra_degenerate");
        }
        if (coeff.length === 2) {
            s.requireCondition(conditions, m, "!=");
            steps.push(eq(op("*", m, v), s.negate(c)));
            return {status: "solution", roots: [op("/", s.negate(c), m)]};
        }
        // Quadratics with numerical rational coefficients, exact radical results.
        if (![q, m, c].every(s.isNumber)) { s.fail(); }
        const delta = op("-", op("^", m, s.rational(2n)), op("*", s.rational(4n), op("*", q, c)));
        steps.push("Δ = " + s.format(delta));
        if (delta.n < 0n) { return {status: "none", roots: []}; }
        const root = s.squareRoot(delta);
        const denominator = op("*", s.rational(2n), q);
        const first = op("/", op("+", s.negate(m), root), denominator);
        return {status: "solution", roots: s.isZero(root) ? [first] : [
            first, op("/", op("-", s.negate(m), root), denominator)
        ]};
    };

    const parseEquation = input => {
        if (typeof input !== "string" || input.length > 512) { s.fail("algebra_limit"); }
        const parts = input.split("=");
        if (parts.length !== 2) { s.fail("algebra_equation"); }
        return parts.map(s.parse);
    };
    const variables = input => [...new Set(parseEquation(input).flatMap(s.variables))].sort();
    const solve = (input, variable) => {
        const [a, b] = parseEquation(input);
        if (!variables(input).includes(variable)) { s.fail("algebra_variable"); }
        const conditions = [];
        s.checkDomain(a, conditions);
        s.checkDomain(b, conditions);
        const steps = [eq(a, b)];
        let outcome;
        // Polynomial solving handles identities, zero coefficients and repeated variables.
        // Prefer direct isolation for a single occurrence to allow formulas such as A = B / x.
        if (count(a, variable) + count(b, variable) === 1) {
            const left = s.contains(a, variable) ? a : b;
            const right = s.reduce(left === a ? b : a);
            const branchConditions = conditions.slice();
            const branchSteps = steps.slice();
            try {
                const roots = isolate(left, right, variable, branchSteps, branchConditions);
                outcome = {status: roots.length ? "solution" : "none", roots};
                steps.splice(0, steps.length, ...branchSteps);
                conditions.splice(0, conditions.length, ...branchConditions);
            } catch (error) {
                if (!["algebra_unsupported", "algebra_degenerate"].includes(error.message)) { throw error; }
            }
        }
        if (!outcome) { outcome = solvePolynomial(a, b, variable, steps, conditions); }
        const roots = outcome.roots.filter(root => {
            try {
                s.checkDomain(substitute(a, variable, root), []);
                s.checkDomain(substitute(b, variable, root), []);
                return true;
            } catch (error) {
                if (error.message === "algebra_domain") { return false; }
                throw error;
            }
        });
        const solutions = [...new Set(roots.map(s.format))];
        if (outcome.status === "solution" && solutions.length === 0) { outcome.status = "none"; }
        solutions.forEach(value => steps.push(variable + " = " + value));
        return {status: outcome.status, solutions, conditions, steps: [...new Set(steps)]};
    };

    return {solve, variables};
});
