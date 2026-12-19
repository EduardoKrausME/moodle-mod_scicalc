# Changelog

This changelog documents the two most recent releases.

## 1.1.0 - 2026-12-19

### Added

- Client-side equation solving, exact rational results, real quadratic roots and formula rearrangement with domain conditions.
- Polynomial simplification and expansion, algebraic steps, and per-activity controls for the two algebra modes and steps.
- Database upgrade and backup/restore support for the new settings.
- English and Brazilian Portuguese interface strings and automated JavaScript regression tests.

### Fixed

- Correct numerical exponent precedence and validation of malformed expressions, including malformed decimals.
- Isolate browser calculation history by user and activity; legacy shared history is not imported.
- Remove the invalid grade-field reference when restoring a calculator activity.

[Compare 1.0.14...1.1.0](https://github.com/EduardoKrausME/moodle-mod_scicalc/compare/1.0.14...1.1.0)

## 1.0.14 - 2026-10-15

### Changed

- Updated the existing plugin icon image at `pix/icon.png` and removed the separate `pix/icon.svg` asset.
- Updated the plugin release identifier from `1.0.13` to `1.0.14` and its build number from `2026101500` to `2026101501`.

No functional changes to the scientific calculator activity were identified between the published `1.0.13` and `1.0.14` tags.

[Compare 1.0.13...1.0.14](https://github.com/EduardoKrausME/moodle-mod_scicalc/compare/1.0.13...1.0.14)

