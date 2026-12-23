#!/bin/bash
set -e

BASE="/mnt/c/Users/danys/Documents/MultiTool/HomeChats/Chat-3"
VERSION="${1:-1.1.0}"
SRC="$BASE/lumen-desktop/dist-$VERSION/linux-unpacked"
OUT="$BASE/lumen-desktop/dist-$VERSION/Lumen-$VERSION-x86_64.AppImage"
WORK="$HOME/lumen-appimage"

rm -rf "$WORK"
mkdir -p "$WORK/Lumen.AppDir/usr/bin"
cp -a "$SRC/." "$WORK/Lumen.AppDir/usr/bin/"
cp "$BASE/lumen-desktop/build/icon.png" "$WORK/Lumen.AppDir/lumen-desktop.png"

cat > "$WORK/Lumen.AppDir/lumen-desktop.desktop" <<'DESKTOP'
[Desktop Entry]
Type=Application
Name=Люмен
Comment=Локальный ИИ-ассистент
Exec=lumen-desktop
Icon=lumen-desktop
Categories=Utility;
Terminal=false
DESKTOP

cat > "$WORK/Lumen.AppDir/AppRun" <<'APPRUN'
#!/bin/sh
HERE="$(dirname "$(readlink -f "$0")")"
exec "$HERE/usr/bin/lumen-desktop" "$@"
APPRUN
chmod +x "$WORK/Lumen.AppDir/AppRun"

cd "$WORK"
if [ ! -x appimagetool ]; then
  curl -sL -o appimagetool https://github.com/AppImage/appimagetool/releases/download/continuous/appimagetool-x86_64.AppImage
  chmod +x appimagetool
fi

APPIMAGE_EXTRACT_AND_RUN=1 ./appimagetool Lumen.AppDir "$OUT" 2>&1 | tail -12
ls -la "$OUT"
