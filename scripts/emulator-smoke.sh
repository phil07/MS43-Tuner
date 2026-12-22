#!/usr/bin/env bash
# Startet die App im Emulator und prüft, dass die Oberfläche erscheint.
set -uo pipefail
mkdir -p emulator
adb install -r android/app/build/outputs/apk/debug/app-debug.apk || exit 1
adb logcat -c
adb shell am start -W -n de.ms43.tuner/.Main
ok=1
for i in $(seq 1 20); do
  sleep 3
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 && adb pull /sdcard/ui.xml emulator/ui.xml >/dev/null 2>&1
  if grep -q "Dateien laden" emulator/ui.xml 2>/dev/null; then ok=0; break; fi
done
adb exec-out screencap -p > emulator/start.png
adb logcat -d > emulator/logcat.txt
if grep -E "FATAL EXCEPTION|chromium.*Uncaught" emulator/logcat.txt; then ok=1; fi
[ $ok = 0 ] && echo "App läuft." || echo "::error::App-Oberfläche ist nicht erschienen oder abgestürzt."
exit $ok
