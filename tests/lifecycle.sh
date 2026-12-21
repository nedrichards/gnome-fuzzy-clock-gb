#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
fixture=$(mktemp -d)
trap 'rm -rf -- "$fixture"' EXIT

# Stand in for the two Shell-only imports. Keep Gio, signals and the
# clock-to-label binding native, without touching the desktop session.
sed -e "s|resource:///org/gnome/shell/ui/main.js|./shell.js|" \
    -e "s|resource:///org/gnome/shell/extensions/extension.js|./shell.js|" \
    extension.js > "$fixture/extension.js"
cat > "$fixture/shell.js" <<'JS'
export class Extension {}
export const panel = {statusArea: {}};
JS
cp fuzzyTime.js tests/lifecycle.js "$fixture/"
GSETTINGS_BACKEND=memory gjs -m "$fixture/lifecycle.js"
