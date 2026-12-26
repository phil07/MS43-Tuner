#!/usr/bin/env bash
# Startet die App im Emulator und prüft, dass die Oberfläche erscheint.
set -uo pipefail
mkdir -p emulator
adb install -r android/app/build/outputs/apk/debug/app-debug.apk || exit 1
# Hänger anderer System-Apps (z. B. Launcher) sollen die Oberfläche nicht verdecken
adb shell settings put global hide_error_dialogs 1
adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS >/dev/null 2>&1
adb logcat -c
adb shell am start -W -n de.ms43.tuner/.Main
ok=1
for i in $(seq 1 20); do
  sleep 3
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 && adb pull /sdcard/ui.xml emulator/ui.xml >/dev/null 2>&1
  if grep -q "BIN laden" emulator/ui.xml 2>/dev/null; then ok=0; break; fi
done
adb exec-out screencap -p > emulator/start.png
adb logcat -d > emulator/logcat.txt
# "FATAL EXCEPTION: UiAutomation" ist ein Absturz des Prüfwerkzeugs uiautomator, nicht der App
if grep -E "FATAL EXCEPTION|chromium.*Uncaught|ANR in de\.ms43\.tuner" emulator/logcat.txt | grep -v "FATAL EXCEPTION: UiAutomation"; then ok=1; fi
[ $ok = 0 ] && echo "App läuft." || echo "::error::App-Oberfläche ist nicht erschienen oder abgestürzt."
exit $ok
