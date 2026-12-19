# mod_scicalc - Scientific Calculator (Moodle mod)

**mod_scicalc** adds a modern, lightweight, responsive **Scientific Calculator** activity to a course, built in **JavaScript (client-side)** with a clean UI.

> It does not use `eval()` - expressions are interpreted by a simple parser (tokenization + shunting-yard + RPN), offering more security and control.

## Features

* Moodle activity: **“Scientific Calculator”**
* Responsive interface with buttons:

  * Operations: `+ - * / % ^`
  * Parentheses: `( )`
  * Constants: `pi`, `e`
  * Functions: `sin`, `cos`, `tan`, `asin`, `acos`, `atan`, `sqrt`, `abs`, `ln`, `log`, `exp`, `pow`, `min`, `max`, `floor`, `ceil`, `round`
  * Factorial: `!`
* Input field with **Enter = calculate**
* **Solve** mode with variable selection, real roots, domain conditions and algebraic steps
* **Simplify and expand** mode for multivariable polynomials with exact rational coefficients
* Activity settings to enable Solve, Simplify and the display of steps independently
* **Local history** in the browser, scoped to the Moodle user and activity, with click-to-reuse calculations
* `course_module_viewed` event triggered when accessing the activity
* No personal data stored by the plugin on the Moodle server (Privacy Provider `null_provider`)

## How to use

1. In the course, turn editing on.
2. Click **“Add an activity or resource”**.
3. Select **“Scientific Calculator”**.
4. Set the name and (optionally) a description.
5. Save.

When opening the activity, the user will see the calculator with a display, buttons, and history.

## Example expressions

* Basic operations:

  * `2+2*3`
  * `(10-4)/2`
* Power and root:

  * `2^10`
  * `sqrt(9)*2`
* Trigonometry:

  * `sin(pi/2)`
  * `cos(0)`
* Logarithms:

  * `ln(e)`
  * `log(1000)`
* Useful functions:

  * `abs(-12)`
  * `pow(2,8)`
  * `min(10,3)`
  * `max(10,3)`
* Factorial:

  * `5!`

> Tip: function buttons automatically insert `func(` to make it easier.

## Algebra

Select Solve and enter an equation, then choose the variable to isolate:

* `F=m*a`, solve for `m` -> `F/a`, provided `a != 0`
* `V=pi*r^2*h`, solve for `h` -> `V/(pi*r^2)`
* `2*x+6=20` -> `x = 7`
* `x^2-9=0` -> `x = 3` or `x = -3`
* `E=m*c^2`, solve for `c` -> both real square-root branches, when defined

In Simplify and expand mode, enter `2*x+3*x` or `(x+2)^2`.
Variable names are case-sensitive; lowercase `pi` and `e` are reserved constants.
Use explicit multiplication between named variables or before parentheses, e.g. `m*a` or `x*(x+1)`.

The bounded algebra engine handles single-occurrence rearrangements with arithmetic and squares/square
roots, linear equations, numerical quadratic equations, and polynomial simplification (with rational
numeric denominators). It is not a general-purpose CAS: transcendental equations, arbitrary powers,
symbolic quadratic coefficients and general rational equations are not supported.
Conditional solutions apply only when the listed conditions hold; substitute special parameter
values into the original equation to solve those cases separately. No external service or AI is used.

Teachers can hide either algebra mode or its steps per activity. Existing and new activities enable these
features by default. This is a presentation setting, not an exam security boundary.

The ordinary calculator remains the default mode. Its history is local to the browser; legacy history
was not imported into the new user-scoped storage because its original owner could not be determined.

## Automated JavaScript tests

Run `node --test tests/js/algebra.test.cjs` to test the AMD source and
`SCICALC_BUILD=1 node --test tests/js/algebra.test.cjs` to test the deployed AMD build.

## Security

* **No `eval()`**
* The plugin interprets expressions via:

  * Tokenization
  * Conversion to RPN (Shunting-yard)
  * RPN evaluation (stack)

This reduces common risks of arbitrary code execution found in `eval`-based calculators.

## 🧩 Compatibility

* Moodle **4.0+**
* Interface based on Moodle’s standard Bootstrap

## Support

For questions, bugs, improvements, or suggestions:

* GitHub Issues:
  [https://github.com/EduardoKrausME/moodle-mod_scicalc/issues](https://github.com/EduardoKrausME/moodle-mod_scicalc/issues)

* Direct contact:
  [https://eduardokraus.com/contato](https://eduardokraus.com/contato)

When opening a ticket, it really helps to include:

* Moodle version
* steps to reproduce
* affected provider (component + name)
* a template example (without sensitive data)
* cron / task logs (if it’s about digest)
