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
 * symbolic.js
 *
 * @package   mod_scicalc
 * @copyright 2026 Eduardo Kraus {@link https://eduardokraus.com}
 * @license   http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

define([], function () {
    "use strict";

    // The symbolic engine intentionally supports a bounded real-algebra grammar.
    const fail = (key = "algebra_unsupported") => {
        throw new Error(key);
    };
    const maxBits = 256;
    const gcd = (a, b) => b === 0n ? (a < 0n ? -a : a) : gcd(b, a % b);
    const rational = (n, d = 1n) => {
        if (d === 0n) {
            fail("algebra_domain");
        }
        const g = gcd(n, d);
        n = n / g;
        d = d / g;
        if (d < 0n) {
            n = -n;
            d = -d;
        }
        if (n.toString(2).length > maxBits || d.toString(2).length > maxBits) {
            fail("algebra_limit");
        }
        return {kind: "number", n, d};
    };
    const zero = rational(0n);
    const one = rational(1n);
    const isNumber = a => a.kind === "number";
    const isZero = a => isNumber(a) && a.n === 0n;
    const isOne = a => isNumber(a) && a.n === a.d;
    const integer = a => isNumber(a) && a.d === 1n;
    const id = name => ({kind: "identifier", name});
    const binary = (op, left, right) => ({kind: "binary", op, left, right});
    const unary = (op, value) => ({kind: "unary", op, value});
    const call = (name, value) => ({kind: "call", name, value});

    /**
     * Parse exact decimal literals, including bounded scientific notation.
     * @param {string} token
     * @returns {Object}
     */
    const number = token => {
        const parts = token.toLowerCase().split("e");
        const exp = Number(parts[1] || "0");
        if (Math.abs(exp) > 30 || parts[0].length > 40) {
            fail("algebra_limit");
        }
        const pieces = parts[0].split(".");
        const decimals = (pieces[1] || "").length - exp;
        const value = BigInt(pieces.join(""));
        return decimals >= 0 ? rational(value, 10n ** BigInt(decimals)) : rational(value * 10n ** BigInt(-decimals));
    };

    /**
     * Strict recursive-descent parser with conventional power precedence.
     * @param {string} input
     * @returns {Object}
     */
    const parse = input => {
        if (typeof input !== "string" || input.length > 512) {
            fail("algebra_limit");
        }
        const tokens = [];
        let remaining = input.trim();
        while (remaining.length) {
            const match = /^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|^[A-Za-z_][A-Za-z_0-9]*|^[+*/^()\-]/.exec(remaining);
            if (!match) {
                fail("algebra_invalid");
            }
            tokens.push(match[0]);
            if (tokens.length > 160) {
                fail("algebra_limit");
            }
            remaining = remaining.slice(match[0].length).trimStart();
        }
        let pos = 0;
        const take = token => {
            if (tokens[pos] === token) {
                pos++;
                return true;
            }
            return false;
        };
        const primary = () => {
            if (take("(")) {
                const value = sum();
                if (!take(")")) {
                    fail("algebra_invalid");
                }
                return value;
            }
            const token = tokens[pos++];
            if (!token) {
                fail("algebra_invalid");
            }
            if (/^[0-9.]/.test(token)) {
                return number(token);
            }
            if (/^[A-Za-z_]/.test(token)) {
                if (token === "sqrt" && take("(")) {
                    const value = sum();
                    if (!take(")")) {
                        fail("algebra_invalid");
                    }
                    return call("sqrt", value);
                }
                if (tokens[pos] === "(") {
                    fail("algebra_unsupported");
                }
                return id(token);
            }
            fail("algebra_invalid");
        };
        const power = () => {
            const value = primary();
            return take("^") ? binary("^", value, signed()) : value;
        };
        const signed = () => take("-") ? unary("-", signed()) : take("+") ? signed() : power();
        const product = () => {
            let value = signed();
            while (pos < tokens.length) {
                if (take("*")) {
                    value = binary("*", value, signed());
                } else if (take("/")) {
                    value = binary("/", value, signed());
                } else if (tokens[pos] === "(" || /^[A-Za-z_]/.test(tokens[pos])) {
                    value = binary("*", value, signed());
                } else {
                    break;
                }
            }
            return value;
        };
        const sum = () => {
            let value = product();
            while (pos < tokens.length) {
                if (take("+")) {
                    value = binary("+", value, product());
                } else if (take("-")) {
                    value = binary("-", value, product());
                } else {
                    break;
                }
            }
            return value;
        };
        const result = sum();
        if (pos !== tokens.length) {
            fail("algebra_invalid");
        }
        return result;
    };

    // Parenthesize binary children so the output can be parsed without changing meaning.
    const format = a => {
        if (a.kind === "number") {
            return a.d === 1n ? String(a.n) : String(a.n) + "/" + String(a.d);
        }
        if (a.kind === "identifier") {
            return a.name;
        }
        if (a.kind === "call") {
            return a.name + "(" + format(a.value) + ")";
        }
        if (a.kind === "unary") {
            return "-(" + format(a.value) + ")";
        }
        const child = value => value.kind === "binary" || value.kind === "unary" ||
            (isNumber(value) && (value.d !== 1n || value.n < 0n)) ? "(" + format(value) + ")" : format(value);
        return child(a.left) + " " + a.op + " " + child(a.right);
    };
    const same = (a, b) => format(a) === format(b);
    const negate = a => isNumber(a) ? rational(-a.n, a.d) : a.kind === "unary" ? a.value : unary("-", a);
    const operate = (op, a, b) => {
        if (op === "/" && isZero(b)) {
            fail("algebra_domain");
        }
        if (isNumber(a) && isNumber(b)) {
            if (op === "+") { return rational(a.n * b.d + b.n * a.d, a.d * b.d); }
            if (op === "-") { return rational(a.n * b.d - b.n * a.d, a.d * b.d); }
            if (op === "*") { return rational(a.n * b.n, a.d * b.d); }
            if (op === "/") { return rational(a.n * b.d, a.d * b.n); }
            if (op === "^" && integer(b)) {
                if (b.n > 12n || b.n < -12n) { fail("algebra_limit"); }
                if (isZero(a) && b.n <= 0n) { fail("algebra_domain"); }
                return b.n >= 0n ? rational(a.n ** b.n, a.d ** b.n) : rational(a.d ** -b.n, a.n ** -b.n);
            }
        }
        if (op === "+") {
            if (isZero(a)) { return b; }
            if (isZero(b)) { return a; }
        } else if (op === "-") {
            if (isZero(b)) { return a; }
            if (isZero(a)) { return negate(b); }
            if (same(a, b)) { return zero; }
        } else if (op === "*") {
            if (isZero(a) || isZero(b)) { return zero; }
            if (isOne(a)) { return b; }
            if (isOne(b)) { return a; }
            if (same(a, b)) { return binary("^", a, rational(2n)); }
        } else if (op === "/") {
            if (isOne(b)) { return a; }
            if (isZero(a)) { return zero; }
        } else if (op === "^" && isOne(b)) {
            return a;
        }
        return binary(op, a, b);
    };

    const squareRoot = a => {
        if (isNumber(a)) {
            if (a.n < 0n) { fail("algebra_domain"); }
            const root = n => {
                let x = n;
                let y = (x + 1n) / 2n;
                while (y < x) {
                    x = y;
                    y = (x + n / x) / 2n;
                }
                return x;
            };
            const n = root(a.n);
            const d = root(a.d);
            if (n * n === a.n && d * d === a.d) {
                return rational(n, d);
            }
        }
        return call("sqrt", a);
    };
    const reduce = a => {
        if (a.kind === "unary") { return negate(reduce(a.value)); }
        if (a.kind === "call") { return squareRoot(reduce(a.value)); }
        if (a.kind === "binary") { return operate(a.op, reduce(a.left), reduce(a.right)); }
        return a;
    };
    const contains = (a, name) => a.kind === "identifier" ? a.name === name :
        a.kind === "binary" ? contains(a.left, name) || contains(a.right, name) :
            a.value ? contains(a.value, name) : false;
    const variables = a => {
        const result = new Set();
        const walk = node => {
            if (node.kind === "identifier" && !["pi", "e"].includes(node.name)) { result.add(node.name); }
            if (node.kind === "binary") { walk(node.left); walk(node.right); }
            if (node.value) { walk(node.value); }
        };
        walk(a);
        return [...result].sort();
    };

    // Save domain restrictions before any simplification can eliminate a denominator.
    const requireCondition = (conditions, a, op) => {
        a = reduce(a);
        if (isNumber(a)) {
            if ((op === "!=" && a.n === 0n) || (op === ">=" && a.n < 0n)) {
                fail("algebra_domain");
            }
            return;
        }
        const condition = format(a) + " " + op + " 0";
        if (!conditions.includes(condition)) { conditions.push(condition); }
    };
    const checkDomain = (a, conditions) => {
        if (a.kind === "binary") {
            checkDomain(a.left, conditions);
            checkDomain(a.right, conditions);
            if (a.op === "/") { requireCondition(conditions, a.right, "!="); }
            if (a.op === "^") {
                const exponent = reduce(a.right);
                if (!integer(exponent) || exponent.n > 12n || exponent.n < -12n) {
                    fail("algebra_unsupported");
                }
                if (exponent.n <= 0n) { requireCondition(conditions, a.left, "!="); }
            }
        } else if (a.kind === "call") {
            checkDomain(a.value, conditions);
            requireCondition(conditions, a.value, ">=");
        } else if (a.kind === "unary") {
            checkDomain(a.value, conditions);
        }
    };

    return {parse, format, reduce, rational, zero, one, id, binary, operate, negate, squareRoot,
        isNumber, isZero, isOne, integer, contains, variables, requireCondition, checkDomain, fail};
});
