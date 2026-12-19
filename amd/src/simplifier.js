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
 * simplifier.js
 *
 * @package   mod_scicalc
 * @copyright 2026 Eduardo Kraus {@link https://eduardokraus.com}
 * @license   http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

define(["mod_scicalc/symbolic"], function (s) {
    "use strict";

    // Sparse polynomials: each term has an exact rational coefficient and a sorted list of factors.
    const constant = value => [{factors: [], value}];
    const combine = terms => {
        const map = new Map();
        terms.forEach(term => {
            const factors = term.factors.slice().sort();
            const key = JSON.stringify(factors);
            const previous = map.get(key);
            map.set(key, {factors, value: previous ? s.operate("+", previous.value, term.value) : term.value});
        });
        if (map.size > 100) { s.fail("algebra_limit"); }
        return [...map.values()].filter(term => !s.isZero(term.value));
    };
    const scale = (terms, factor) => terms.map(term => ({
        factors: term.factors, value: s.operate("*", term.value, factor)
    }));
    const multiply = (left, right) => {
        if (left.length * right.length > 1000) { s.fail("algebra_limit"); }
        const terms = [];
        left.forEach(a => right.forEach(b => {
            const factors = [...a.factors, ...b.factors];
            if (factors.length > 12) { s.fail("algebra_limit"); }
            terms.push({factors, value: s.operate("*", a.value, b.value)});
        }));
        return combine(terms);
    };
    const polynomial = a => {
        if (s.isNumber(a)) { return constant(a); }
        if (a.kind === "identifier") { return [{factors: [a.name], value: s.one}]; }
        if (a.kind === "unary") { return scale(polynomial(a.value), s.rational(-1n)); }
        if (a.kind === "call") {
            const reduced = s.reduce(a);
            if (s.isNumber(reduced)) { return constant(reduced); }
            s.fail();
        }
        const left = polynomial(a.left);
        if (a.op === "^") {
            const exponent = s.reduce(a.right);
            if (!s.integer(exponent) || exponent.n < 0n || exponent.n > 12n) { s.fail(); }
            let result = constant(s.one);
            for (let i = 0n; i < exponent.n; i++) { result = multiply(result, left); }
            return result;
        }
        if (a.op === "/") {
            const denominator = s.reduce(a.right);
            if (!s.isNumber(denominator)) { s.fail(); }
            return scale(left, s.operate("/", s.one, denominator));
        }
        const right = polynomial(a.right);
        if (a.op === "*") { return multiply(left, right); }
        return combine([...left, ...scale(right, a.op === "+" ? s.one : s.rational(-1n))]);
    };
    const render = terms => {
        const ordered = combine(terms).sort((a, b) => b.factors.length - a.factors.length ||
            a.factors.join("*").localeCompare(b.factors.join("*")));
        if (!ordered.length) { return "0"; }
        return ordered.map((term, index) => {
            const negative = term.value.n < 0n;
            const value = negative ? s.negate(term.value) : term.value;
            const powers = new Map();
            term.factors.forEach(name => powers.set(name, (powers.get(name) || 0) + 1));
            const factors = Array.from(powers, ([name, exp]) => exp === 1 ? name : name + "^" + exp);
            if (!s.isOne(value) || !factors.length) {
                const text = s.format(value);
                factors.unshift(value.d === 1n || !factors.length ? text : "(" + text + ")");
            }
            return (index === 0 ? (negative ? "-" : "") : (negative ? " - " : " + ")) + factors.join("*");
        }).join("");
    };
    const simplify = input => {
        const expression = s.parse(input);
        const conditions = [];
        s.checkDomain(expression, conditions);
        const result = render(polynomial(expression));
        return {status: "solution", solutions: [result], conditions, steps: [input.trim(), result]};
    };
    return {simplify};
});
