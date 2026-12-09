#!/bin/bash
# Adds the Quintolabs fork badge (red dot) to the app icons that generate.sh produced.
# Run once after generate.sh; running it twice draws the dot twice.
# Badges resources/build/icon.icns (128 px slots and up), resources/build/icon.png and resources/icon.png.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
RESOURCES_DIR="$(dirname "$SCRIPT_DIR")"
BUILD_DIR="$RESOURCES_DIR/build"
BADGE="$SCRIPT_DIR/add-fork-badge.swift"
TMP_DIR=$(mktemp -d)
trap 'rm -rf "$TMP_DIR"' EXIT

badge() {
  swift "$BADGE" "$1" "$1"
}

ICONSET_DIR="$TMP_DIR/icon.iconset"
iconutil -c iconset "$BUILD_DIR/icon.icns" -o "$ICONSET_DIR"
# The 16-64 px slots are trimmed to the tile edge and too small to show a dot.
for icon_file in \
  icon_128x128.png icon_128x128@2x.png \
  icon_256x256.png icon_256x256@2x.png \
  icon_512x512.png icon_512x512@2x.png; do
  badge "$ICONSET_DIR/$icon_file"
done
iconutil -c icns "$ICONSET_DIR" -o "$BUILD_DIR/icon.icns"
echo "  -> resources/build/icon.icns"

badge "$BUILD_DIR/icon.png"
echo "  -> resources/build/icon.png"
badge "$RESOURCES_DIR/icon.png"
echo "  -> resources/icon.png"
