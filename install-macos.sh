#!/bin/sh
set -eu

if [ "$(uname -s)" != Darwin ] || [ "$(uname -m)" != arm64 ]; then
  echo 'This installer requires an Apple Silicon Mac.' >&2
  exit 1
fi

source_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
destination="$HOME/Applications/Orca Quintolabs.app"
if [ -e "$destination" ]; then
  echo "The app already exists at $destination; it was not overwritten." >&2
  exit 1
fi

temporary=$(mktemp -d "${TMPDIR:-/tmp}/orca-installer.XXXXXXXX")
mounted=0
cleanup() {
  if [ "$mounted" -eq 1 ]; then hdiutil detach "$temporary/mount" -quiet || true; fi
  rm -rf "$temporary"
}
trap cleanup EXIT HUP INT TERM

cat "$source_dir"/installer.part.* > "$temporary/orca.dmg"
expected=$(awk '{print $1}' "$source_dir/sha256.txt")
actual=$(shasum -a 256 "$temporary/orca.dmg" | awk '{print $1}')
if [ "$actual" != "$expected" ]; then
  echo 'Installer checksum does not match; the app was not installed.' >&2
  exit 1
fi
mkdir "$temporary/mount"
hdiutil attach -nobrowse -readonly -quiet -mountpoint "$temporary/mount" "$temporary/orca.dmg"
mounted=1
identifier=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$temporary/mount/Orca.app/Contents/Info.plist")
if [ "$identifier" != es.quintolabs.orca ]; then
  echo 'Installer has an unexpected app identity.' >&2
  exit 1
fi
mkdir -p "$HOME/Applications"
ditto "$temporary/mount/Orca.app" "$temporary/Orca Quintolabs.app"
if [ -e "$destination" ]; then
  echo "The app appeared at $destination; it was not overwritten." >&2
  exit 1
fi
mv "$temporary/Orca Quintolabs.app" "$destination"
printf 'Installed %s\nLaunch with: open "%s"\n' "$destination" "$destination"
printf '%s\n' 'This is an ad-hoc-signed development build; it is not notarized.'
