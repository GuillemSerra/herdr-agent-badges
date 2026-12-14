#!/bin/sh
# Installs the agent-badges mod. See INSTALL.md.
set -eu

home=${HERDR_APP_HOME:-$HOME/.config/herdr-app}
dst=$home/mods/agent-badges
case $dst in
  /*) ;;
  *) dst=$PWD/$dst ;;
esac
cd "$(dirname "$0")"
files="mod.json main.js badges.js"

for f in $files settings.example.json; do
  if [ ! -f "$f" ]; then
    echo "$f is missing in $PWD, so $dst did not change." >&2
    exit 1
  fi
done
if [ -d "$dst" ] && [ ! -w "$dst" ]; then
  echo "$dst is not writable, so $dst did not change. Make it writable, then run install.sh again." >&2
  exit 1
fi

tmp=$(mktemp -d "${TMPDIR:-/tmp}/agent-badges.XXXXXX")
trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/mod"
for f in $files settings.example.json; do cp "$f" "$tmp/mod/$f"; done
cp -R icons "$tmp/mod/icons"
new_settings=
if [ ! -f "$dst/settings.json" ]; then
  cp settings.example.json "$tmp/mod/settings.json"
  new_settings=1
fi

if ! herdr-app check "$tmp/mod"; then
  echo "herdr-app check failed on the files in $tmp/mod, so $dst did not change." >&2
  exit 1
fi

mkdir -p "$dst/icons"
for f in $files settings.example.json; do cp "$tmp/mod/$f" "$dst/.$f.new"; done
for f in $files settings.example.json; do mv -f "$dst/.$f.new" "$dst/$f"; done
cp -R "$tmp/mod/icons/." "$dst/icons/"
[ -z "$new_settings" ] || cp "$tmp/mod/settings.json" "$dst/settings.json"

echo "Installed agent-badges into $dst"
if [ -n "$new_settings" ]; then
  echo "Wrote $dst/settings.json from settings.example.json. Edit it: set your label key and your states."
else
  echo "Kept your $dst/settings.json."
fi
