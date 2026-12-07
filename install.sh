#!/bin/bash
# Lucent installer for macOS.
#   curl -fsSL https://downloadlucent.vercel.app/install.sh | bash
#
# Downloads the newest Lucent for your Mac (Apple silicon or Intel) from Lucent's GitHub releases,
# puts it in Applications and opens it. Files fetched with curl aren't quarantined, so macOS doesn't
# show a "can't be opened" prompt. Run the same line again any time to update.
set -uo pipefail

REPO="caulculaslegend-dev/lucent"
TMP=""
MNT=""

say()  { printf '%s\n' "$*"; }
fail() { printf '\n\033[31m✗\033[0m %s\n\n' "$*" >&2; exit 1; }
cleanup() {
  [ -n "$MNT" ] && hdiutil detach "$MNT" -force -quiet >/dev/null 2>&1
  [ -n "$TMP" ] && rm -rf "$TMP" >/dev/null 2>&1
  return 0
}
trap cleanup EXIT

# ---- this Mac
[ "$(uname -s)" = "Darwin" ] || fail "This installer is for Macs. On Windows, download Lucent-windows-setup.exe from the website."
OSV="$(sw_vers -productVersion 2>/dev/null || echo 0)"
[ "${OSV%%.*}" -ge 12 ] 2>/dev/null || fail "Lucent needs macOS 12 Monterey or newer. This Mac has macOS $OSV."
# hw.optional.arm64 is 1 on Apple silicon even when Terminal itself runs under Rosetta.
if [ "$(sysctl -n hw.optional.arm64 2>/dev/null || echo 0)" = "1" ]; then
  FILE="Lucent-mac-apple-silicon.dmg"; KIND="Apple silicon"
else
  FILE="Lucent-mac-intel.dmg"; KIND="Intel"
fi
URL="https://github.com/$REPO/releases/latest/download/$FILE"
FALLBACK_URL="https://github.com/$REPO/releases/download/v2.5.6/$FILE"

TMP="$(mktemp -d "${TMPDIR:-/tmp}/lucent.XXXXXX")" || fail "Couldn't make a temporary folder."
MNT="$TMP/volume"

# ---- download
say "Downloading Lucent for $KIND Macs…"
if ! curl -fL --retry 3 --retry-delay 2 --progress-bar -o "$TMP/Lucent.dmg" "$URL"; then
  curl -fL --retry 3 --retry-delay 2 --progress-bar -o "$TMP/Lucent.dmg" "$FALLBACK_URL" \
    || fail "The download didn't work. Check your internet connection and run the command again."
fi

# ---- open the disk image
mkdir -p "$MNT"
hdiutil attach "$TMP/Lucent.dmg" -nobrowse -readonly -noautoopen -mountpoint "$MNT" -quiet \
  || fail "The download looks damaged. Run the command again."
[ -d "$MNT/Lucent.app" ] || fail "The download didn't contain Lucent.app. Try again in a minute."
VER="$(/usr/libexec/PlistBuddy -c 'Print CFBundleShortVersionString' "$MNT/Lucent.app/Contents/Info.plist" 2>/dev/null || echo '')"

# ---- quit the running copy, so the new version is the one that opens
if pgrep -f "Lucent.app/Contents/MacOS/" >/dev/null 2>&1; then
  say "Closing the Lucent that's running…"
  osascript -e 'if application id "app.lucent.desktop" is running then tell application id "app.lucent.desktop" to quit' >/dev/null 2>&1
  for _ in 1 2 3 4 5 6 7 8 9 10; do pgrep -f "Lucent.app/Contents/MacOS/" >/dev/null 2>&1 || break; sleep 1; done
  pkill -f "Lucent.app/Contents/MacOS/" >/dev/null 2>&1
  sleep 1
fi

# ---- replace the old copy
DEST="/Applications"
[ -w "$DEST" ] || { DEST="$HOME/Applications"; mkdir -p "$DEST"; }
TARGET="$DEST/Lucent.app"
if [ -e "$TARGET" ]; then
  say "Replacing the Lucent in ${DEST}…"
  rm -rf "$TARGET" >/dev/null 2>&1 || mv "$TARGET" "$TMP/Lucent-old.app" >/dev/null 2>&1
  if [ -e "$TARGET" ]; then
    osascript -e "tell application \"Finder\" to delete (POSIX file \"$TARGET\" as alias)" >/dev/null 2>&1
  fi
  if [ -e "$TARGET" ]; then
    DEST="$HOME/Applications"
    mkdir -p "$DEST"
    TARGET="$DEST/Lucent.app"
    rm -rf "$TARGET" >/dev/null 2>&1
  fi
else
  say "Installing…"
fi

if ! ditto "$MNT/Lucent.app" "$TARGET" >/dev/null 2>&1; then
  DEST="$HOME/Applications"
  mkdir -p "$DEST"
  TARGET="$DEST/Lucent.app"
  rm -rf "$TARGET" >/dev/null 2>&1
  ditto "$MNT/Lucent.app" "$TARGET" || fail "Couldn't copy Lucent into $DEST. Make sure there's free space and run the command again."
fi
xattr -cr "$TARGET" >/dev/null 2>&1 || xattr -dr com.apple.quarantine "$TARGET" >/dev/null 2>&1
codesign --force --deep --sign - "$TARGET" >/dev/null 2>&1 || true

# ---- open it
say ""
say "✓ Lucent ${VER:+$VER }is in $DEST. Opening it now."
open "$TARGET" || "$TARGET/Contents/MacOS/Lucent" >/dev/null 2>&1 &
