# Fuzzy Clock GB

A GNOME Shell extension that replaces the panel time with an opinionated British
English fuzzy time while keeping the existing date menu behaviour. No matter
what your locale is, this part of it will behave as if you're in `en-GB`.

![The extension, showing the current time and date](screenshot.png "Extension screenshot")

## Scope

- Supports GNOME Shell `45` through `51`
- Changes only the panel label text

Support for GNOME Shell 45 through 51 is intentional. Before adding another
release to `metadata.json`, verify the extension against that GNOME release.

## Install

To link this checkout into your local GNOME Shell extensions directory, run

```sh
./scripts/install-local.sh
gnome-extensions enable fuzzy-clock-gb@nedrichards
```

The script replaces existing symlinks and leaves packaged installations alone.
To update a packaged installation, build and [check the ZIP](docs/maintenance.md)
first, then run

```sh
gnome-extensions install --force dist/fuzzy-clock-gb@nedrichards.shell-extension.zip
```

Restart Shell on X11 or log out and back in on Wayland to load changed code.
To disable the extension, run `./scripts/disable-local.sh`.

## Development

Run `npm test` for lint, syntax checks and formatting tests.
Run `bash tests/lifecycle.sh` to exercise the clock with GJS and isolated settings.
Build the ZIP with `./scripts/package.sh`.

---
*Co authored with Codex, and although I don't think it would fall foul of the
policy you're unlikely to find this on
[extensions.gnome.org][review-guidelines]
because being respectful is important.*

[review-guidelines]: https://gjs.guide/extensions/review-guidelines/review-guidelines.html

See [Maintenance](docs/maintenance.md) for dependency and CI package checks.

For hosted checks and artifacts, see [continuous integration](docs/CI.md).
