#!/bin/sh
set -eu

if [ "$(uname -s)" != Darwin ] || [ "$(uname -m)" != arm64 ]; then
  echo 'This installer requires an Apple Silicon Mac.' >&2
  exit 1
fi

mode=${1:-}
if [ "$#" -gt 1 ] || { [ -n "$mode" ] && [ "$mode" != --update ]; }; then
  echo 'Usage: ./install.sh [--update]' >&2
  exit 1
fi

installation="/Applications/Orca Quintolabs.app"
app_running() {
  ps -axo command= | awk -v app="$installation/Contents/MacOS/Orca" '
    { sub(/^[[:space:]]+/, ""); if (index($0, app) == 1 && (length($0) == length(app) || substr($0, length(app) + 1, 1) == " ")) found = 1 }
    END { exit !found }
  '
}

if [ -e "$installation" ]; then
  if [ "$mode" != --update ]; then
    echo "The app already exists at $installation; use ./install.sh --update to update it." >&2
    exit 1
  fi
  if app_running; then
    echo 'Quit Orca Quintolabs before updating; no files were changed.' >&2
    exit 1
  fi
  identifier=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$installation/Contents/Info.plist")
  if [ "$identifier" != es.quintolabs.orca ]; then
    echo 'The existing app has an unexpected identity; it was not overwritten.' >&2
    exit 1
  fi
fi

artifact_branch=build/macos-session-unread-hover-result
artifact_commit=2029a6defc43eb1a76f2c8667d50486ee11997fc
temporary=$(mktemp -d "/Applications/.orca-install.XXXXXXXX")
update_complete=0
cleanup() {
  if [ -e "$temporary/previous.app" ] && [ "$update_complete" -eq 0 ]; then
    if [ -e "$installation" ] || ! mv "$temporary/previous.app" "$installation"; then
      echo "The previous app remains at $temporary/previous.app" >&2
      return
    fi
  fi
  rm -rf "$temporary"
}
trap cleanup EXIT
trap 'exit 1' HUP INT TERM

git clone --quiet --single-branch --branch "$artifact_branch" \
  git@github.com-ql:quintolabs-es/orca.git "$temporary/installer"
if [ "$(git -C "$temporary/installer" rev-parse HEAD)" != "$artifact_commit" ]; then
  echo 'The installer revision does not match the expected build; nothing was installed.' >&2
  exit 1
fi

mkdir -p "$temporary/staging"
HOME="$temporary/staging" sh "$temporary/installer/install-macos.sh" > "$temporary/install.log"
if app_running; then
  echo 'Quit Orca Quintolabs before updating; no files were changed.' >&2
  exit 1
fi
if [ -e "$installation" ]; then
  mv "$installation" "$temporary/previous.app"
fi
mv "$temporary/staging/Applications/Orca Quintolabs.app" "$installation"
update_complete=1
printf 'Installed %s\nLaunch with: open "%s"\n' "$installation" "$installation"
printf '%s\n' 'This is an ad-hoc-signed development build; it is not notarized.'
