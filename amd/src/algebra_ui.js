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
 * algebra_ui.js
 *
 * @package   mod_scicalc
 * @copyright 2026 Eduardo Kraus {@link https://eduardokraus.com}
 * @license   http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

define(["mod_scicalc/solver", "mod_scicalc/simplifier"], function (solver, simplifier) {
    "use strict";

    const init = () => {
        const byId = name => document.getElementById(name);
        const mode = byId("scicalc-mode");
        if (!mode) { return; }
        const form = byId("scicalc-algebra-form");
        const expression = byId("scicalc-expression");
        const variable = byId("scicalc-variable");
        const result = byId("scicalc-algebra-result");
        const error = byId("scicalc-algebra-error");
        const solutions = byId("scicalc-solutions");
        const conditions = byId("scicalc-conditions");
        const steps = byId("scicalc-steps");
        const str = key => M.util.get_string(key, "mod_scicalc");
        const show = (element, visible) => element.classList.toggle("d-none", !visible);
        const reset = () => {
            show(result, false);
            show(error, false);
        };
        const refreshVariables = () => {
            const previous = variable.value;
            variable.replaceChildren();
            if (mode.value !== "solve") { return; }
            try {
                solver.variables(expression.value).forEach(name => {
                    const option = document.createElement("option");
                    option.value = name;
                    option.textContent = name;
                    variable.appendChild(option);
                });
                if ([...variable.options].some(option => option.value === previous)) { variable.value = previous; }
            } catch (e) {
                // A partially typed formula is not an error until the user submits it.
            }
        };
        const updateMode = () => {
            const solve = mode.value === "solve";
            const calculate = mode.value === "calculate";
            show(byId("calculator-area"), calculate);
            show(byId("scicalc-algebra"), !calculate);
            show(byId("scicalc-variable-group"), solve);
            show(byId("scicalc-solve-help"), solve);
            show(byId("scicalc-solve-action"), solve);
            show(byId("scicalc-simplify-help"), !solve);
            show(byId("scicalc-simplify-action"), !solve);
            refreshVariables();
            reset();
        };
        const fill = (element, values, tag) => {
            if (!element) { return; }
            element.replaceChildren();
            values.forEach(text => {
                const item = document.createElement(tag);
                item.textContent = text;
                element.appendChild(item);
            });
        };
        mode.addEventListener("change", updateMode);
        expression.addEventListener("input", () => {
            refreshVariables();
            reset();
        });
        variable.addEventListener("change", reset);
        form.addEventListener("submit", event => {
            event.preventDefault();
            reset();
            try {
                const solve = mode.value === "solve";
                const outcome = solve ? solver.solve(expression.value, variable.value) : simplifier.simplify(expression.value);
                const values = outcome.status === "none" ? [str("algebra_no_solution")] :
                    outcome.status === "infinite" ? [str("algebra_infinite")] :
                        outcome.solutions.map(value => solve ? variable.value + " = " + value : value);
                fill(solutions, values, "div");
                fill(conditions, outcome.conditions, "li");
                show(byId("scicalc-condition-group"), outcome.conditions.length > 0);
                byId("scicalc-conditional").textContent = str("algebra_conditional");
                fill(steps, outcome.steps, "li");
                show(result, true);
            } catch (e) {
                const key = ["algebra_invalid", "algebra_unsupported", "algebra_limit", "algebra_domain",
                    "algebra_equation", "algebra_variable", "algebra_degenerate"].includes(e.message) ?
                    e.message : "error_generic";
                error.textContent = str(key);
                show(error, true);
            }
        });
        updateMode();
    };

    return {init};
});
