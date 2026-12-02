#!/bin/bash
# Lucent installer for macOS.
#   curl -fsSL https://caulculaslegend-dev.github.io/lucent/install.sh | bash
# Downloads the newest Lucent for your Mac (Apple Silicon or Intel) from Lucent's GitHub releases,
# copies it into Applications and opens it. Because the file comes in through curl rather than a browser,
# macOS doesn't put it in quarantine, so there's no "can't be opened" prompt. Run it again to update.
set -euo pipefail

REPO="caulculaslegend-dev/lucent"
if [ "$(uname -s)" != "Darwin" ]; then echo "This installer is for Macs. On Windows, download Lucent-windows-setup.exe from the website."; exit 1; fi
if [ "$(uname -m)" = "arm64" ] || [ "$(sysctl -n hw.optional.arm64 2>/dev/null || echo 0)" = "1" ]; then
  FILE="Lucent-mac-apple-silicon.dmg"; KIND="Apple Silicon"
else
  FILE="Lucent-mac-intel.dmg"; KIND="Intel"
fi
URL="https://github.com/$REPO/releases/latest/download/$FILE"
TMP="$(mktemp -d -t lucent)"
MNT="$TMP/volume"
cleanup() { hdiutil detach "$MNT" -quiet >/dev/null 2>&1 || true; rm -rf "$TMP"; }
trap cleanup EXIT

echo "Downloading Lucent for $KIND…"
curl -fL --progress-bar -o "$TMP/Lucent.dmg" "$URL"

echo "Installing…"
mkdir -p "$MNT"
hdiutil attach "$TMP/Lucent.dmg" -nobrowse -readonly -noautoopen -mountpoint "$MNT" -quiet
if [ ! -d "$MNT/Lucent.app" ]; then echo "The download didn't contain Lucent.app. Try again in a minute."; exit 1; fi
# Quit Lucent if it's running, so the new version is the one that opens.
if pgrep -f "Lucent.app/Contents/MacOS/" >/dev/null 2>&1; then
  osascript -e 'if application id "app.lucent.desktop" is running then tell application id "app.lucent.desktop" to quit' >/dev/null 2>&1 || true
  for _ in 1 2 3 4 5 6 7 8 9 10; do pgrep -f "Lucent.app/Contents/MacOS/" >/dev/null 2>&1 || break; sleep 1; done
  pkill -f "Lucent.app/Contents/MacOS/" >/dev/null 2>&1 || true
fi

DEST="/Applications"
if [ ! -w "$DEST" ]; then DEST="$HOME/Applications"; mkdir -p "$DEST"; fi
rm -rf "$DEST/Lucent.app"
ditto "$MNT/Lucent.app" "$DEST/Lucent.app"
xattr -dr com.apple.quarantine "$DEST/Lucent.app" >/dev/null 2>&1 || true

echo "Lucent is in $DEST. Opening it now."
open "$DEST/Lucent.app"
