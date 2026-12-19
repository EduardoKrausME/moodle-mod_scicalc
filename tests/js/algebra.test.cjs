// This file is part of Moodle - https://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const {test} = require("node:test");

const directory = process.env.SCICALC_BUILD === "1" ? "build" : "src";
const extension = directory === "build" ? ".min.js" : ".js";
const modules = new Map();
const load = name => {
    if (!modules.has(name)) {
        const file = path.join(__dirname, "../../amd", directory, name + extension);
        const context = {
            define: (dependencies, factory) => modules.set(name, factory(...dependencies.map(dep => load(dep.split("/")[1]))))
        };
        vm.runInNewContext(fs.readFileSync(file, "utf8"), context, {filename: file});
    }
    return modules.get(name);
};
const solver = load("solver");
const simplifier = load("simplifier");
const calculator = load("calculator");
const equal = (actual, expected) => assert.equal(JSON.stringify(actual), JSON.stringify(expected));
const solve = (equation, variable, expected) => equal(solver.solve(equation, variable).solutions, expected);

test("isolates a named variable in physics formulas", () => {
    solve("F=m*a", "m", ["F / a"]);
    solve("F=m*a", "a", ["F / m"]);
    solve("v=d/t", "d", ["v * t"]);
    solve("v=d/t", "t", ["d / v"]);
    solve("V=pi*r^2*h", "h", ["V / (pi * (r ^ 2))"]);
    assert.ok(solver.solve("F=m*a", "m").conditions.includes("a != 0"));
    equal(solver.variables("E=m*c^2"), ["E", "c", "m"]);
});
test("isolates repeated terms and both sides", () => {
    solve("2x+6=20", "x", ["7"]);
    solve("3*x+1=x+5", "x", ["2"]);
    solve("x+x=3", "x", ["3/2"]);
    solve("x/3=2/7", "x", ["6/7"]);
    solve("2x=0", "x", ["0"]);
});
test("quadratic roots, including direct squares and repeated roots", () => {
    solve("x^2-9=0", "x", ["3", "-3"]);
    solve("(x+1)^2=9", "x", ["2", "-4"]);
    solve("x^2-2*x+1=0", "x", ["1"]);
    solve("x^2=2", "x", ["sqrt(2)", "-(sqrt(2))"]);
    solve("x^2=0", "x", ["0"]);
    const result = solver.solve("E=m*c^2", "c");
    equal(result.solutions, ["sqrt(E / m)", "-(sqrt(E / m))"]);
    assert.ok(result.conditions.includes("E / m >= 0"));
});
test("no real solution and identities", () => {
    assert.equal(solver.solve("x^2+1=0", "x").status, "none");
    assert.equal(solver.solve("sqrt(x)=-2", "x").status, "none");
    assert.equal(solver.solve("x=x+1", "x").status, "none");
    assert.equal(solver.solve("x=x", "x").status, "infinite");
    assert.equal(solver.solve("0*x=0", "x").status, "infinite");
    assert.equal(solver.solve("0*x=3", "x").status, "none");
});
test("polynomial expansion and exact rational coefficients", () => {
    equal(simplifier.simplify("2*x+3*x").solutions, ["5*x"]);
    equal(simplifier.simplify("(x+2)^2").solutions, ["x^2 + 4*x + 4"]);
    equal(simplifier.simplify("(x+y)*(x-y)").solutions, ["x^2 - y^2"]);
    equal(simplifier.simplify("0.25*x+0.5*x").solutions, ["(3/4)*x"]);
    equal(simplifier.simplify("x/3+x/6").solutions, ["(1/2)*x"]);
    equal(simplifier.simplify("-x^2").solutions, ["-x^2"]);
});
test("domain constraints and unsupported equations fail explicitly", () => {
    assert.throws(() => solver.solve("x/0=2", "x"), /algebra_domain/);
    assert.throws(() => solver.solve("x^3=8", "x"), /algebra_unsupported/);
    assert.throws(() => solver.solve("x=y", "z"), /algebra_variable/);
    assert.throws(() => solver.solve("x+1", "x"), /algebra_equation/);
    assert.throws(() => simplifier.simplify("x^100"), /algebra_unsupported|algebra_limit/);
    assert.throws(() => simplifier.simplify("x".repeat(513)), /algebra_limit/);
    assert.throws(() => simplifier.simplify("1.2.3"), /algebra_invalid/);
    assert.throws(() => simplifier.simplify("alert(1)"), /algebra_unsupported/);
    assert.throws(() => simplifier.simplify("1/0"), /algebra_domain/);
    const result = simplifier.simplify("x^0");
    equal(result.solutions, ["1"]);
    assert.ok(result.conditions.includes("x != 0"));
});
test("numeric calculator regression tests", () => {
    for (const [expression, expected] of [
        ["2+2*3", 8], ["(10-4)/2", 3], ["-2^2", -4], ["(-2)^2", 4], ["2^-2", 0.25],
        ["2^3^2", 512], ["--2", 2], ["pow(2,8)", 256], ["min(10,3,5)", 3],
        ["max(min(1,2),3)", 3], ["5!", 120], ["1e-3*1000", 1], ["sqrt(9)*2", 6],
        ["2*-(3+4)", -14], ["sin(30)", 0.5]
    ]) {
        assert.ok(Math.abs(calculator.evaluate(expression) - expected) < 1e-10, expression);
    }
    for (const invalid of ["1.2.3", "2 3 +", "min(,2)", "sin()", "2(3)", "2+", "1/0", "2**3", "pow(2)"]) {
        assert.throws(() => calculator.evaluate(invalid), undefined, invalid);
    }
});


test("algebra UI: variable selection, solve, simplify, conditions, steps and error rendering", () => {
    const element = () => ({
        value: "", children: [], hidden: false, listeners: {},
        classList: {toggle: function (name, flag) { this.owner.hidden = flag; }},
        addEventListener(name, callback) { this.listeners[name] = callback; },
        replaceChildren() { this.children = []; if (this.options) { this.options = this.children; this.value = ""; } },
        appendChild(child) { this.children.push(child); if (this.options && this.children.length === 1) {
            this.value = child.value;
        } },
        fire(name) { this.listeners[name]({preventDefault() {}}); }
    });
    const nodes = new Map();
    const byId = name => {
        if (!nodes.has(name)) {
            const item = element();
            item.classList.owner = item;
            if (name === "scicalc-variable") { item.options = item.children; }
            nodes.set(name, item);
        }
        return nodes.get(name);
    };
    const select = byId("scicalc-mode");
    select.value = "calculate";
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../../amd", directory, "algebra_ui" + extension), "utf8"), {
        document: {getElementById: byId, createElement: element},
        M: {util: {get_string: key => key}},
        define: (deps, factory) => factory(solver, simplifier).init()
    });
    assert.equal(byId("scicalc-algebra").hidden, true);
    select.value = "solve";
    select.fire("change");
    assert.equal(byId("calculator-area").hidden, true);
    const expression = byId("scicalc-expression");
    expression.value = "F=m*a";
    expression.fire("input");
    const variable = byId("scicalc-variable");
    equal(variable.options.map(option => option.value), ["F", "a", "m"]);
    variable.value = "m";
    byId("scicalc-algebra-form").fire("submit");
    assert.equal(byId("scicalc-solutions").children[0].textContent, "m = F / a");
    assert.ok(byId("scicalc-conditions").children.some(item => item.textContent === "a != 0"));
    assert.ok(byId("scicalc-steps").children.length > 1);
    select.value = "simplify";
    select.fire("change");
    assert.equal(byId("scicalc-variable-group").hidden, true);
    expression.value = "(x+2)^2";
    expression.fire("input");
    byId("scicalc-algebra-form").fire("submit");
    assert.equal(byId("scicalc-solutions").children[0].textContent, "x^2 + 4*x + 4");
    expression.value = "1/0";
    expression.fire("input");
    byId("scicalc-algebra-form").fire("submit");
    assert.equal(byId("scicalc-algebra-error").textContent, "algebra_domain");
    assert.equal(byId("scicalc-algebra-result").hidden, true);
    select.value = "calculate";
    select.fire("change");
    assert.equal(byId("calculator-area").hidden, false);
});
