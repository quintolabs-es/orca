#!/bin/sh
set -eu

if [ "$(uname -s)" != Darwin ] || [ "$(uname -m)" != arm64 ]; then
  echo 'This installer requires an Apple Silicon Mac.' >&2
  exit 1
fi

installation="$HOME/Applications/Orca Quintolabs.app"
if [ -e "$installation" ]; then
  echo "The app already exists at $installation; it was not overwritten." >&2
  exit 1
fi

artifact_branch=build/macos-folder-workspaces-v2-result
artifact_commit=5a9eab625452fae8a7a7d750f9fd1bd1870521f1
temporary=$(mktemp -d "${TMPDIR:-/tmp}/orca-download.XXXXXXXX")
cleanup() {
  rm -rf "$temporary"
}
trap cleanup EXIT HUP INT TERM

git clone --quiet --single-branch --branch "$artifact_branch" \
  git@github.com-ql:quintolabs-es/orca.git "$temporary/installer"
if [ "$(git -C "$temporary/installer" rev-parse HEAD)" != "$artifact_commit" ]; then
  echo 'The installer revision does not match the expected build; nothing was installed.' >&2
  exit 1
fi

sh "$temporary/installer/install-macos.sh"
