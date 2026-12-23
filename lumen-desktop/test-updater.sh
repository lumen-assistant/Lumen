#!/bin/bash
set -u
WORK="$HOME/lumen-update-test"
rm -rf "$WORK"
mkdir -p "$WORK"
echo "old" > "$WORK/Lumen-1.0.0.AppImage"

# новый файл — исполняемый скрипт, который отмечает запуск
cat > "$WORK/Lumen-1.1.0.AppImage" <<'EOF'
#!/bin/sh
echo launched > "$(dirname "$0")/launched.txt"
EOF
chmod +x "$WORK/Lumen-1.1.0.AppImage"

# долгий процесс, изображающий приложение
sleep 30 &
APP_PID=$!

script='pid="$1"
old="$2"
new="$3"
while kill -0 "$pid" 2>/dev/null; do sleep 0.3; done
chmod +x "$new"
if [ "$old" != "$new" ]; then rm -f "$old"; fi
nohup "$new" >/dev/null 2>&1 &'

sh -c "$script" lumen-updater "$APP_PID" "$WORK/Lumen-1.0.0.AppImage" "$WORK/Lumen-1.1.0.AppImage" &
sleep 1
kill "$APP_PID" 2>/dev/null
sleep 3

echo "old exists: $([ -f "$WORK/Lumen-1.0.0.AppImage" ] && echo yes || echo no)"
echo "new exists: $([ -f "$WORK/Lumen-1.1.0.AppImage" ] && echo yes || echo no)"
echo "launched: $([ -f "$WORK/launched.txt" ] && echo yes || echo no)"
echo "exec bit: $([ -x "$WORK/Lumen-1.1.0.AppImage" ] && echo yes || echo no)"
