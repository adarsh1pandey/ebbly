#!/usr/bin/env bash
# Runs inside the Android emulator job: installs the app, runs the Maestro flows,
# saves screenshots, the report and any crash lines from the device log.
set -u
OUT="${1:-e2e-results/android}"
APK="${2:-android/app/build/outputs/apk/release/app-release.apk}"
PKG=com.adarshpandey.ebbly
mkdir -p "$OUT"
ROOT="$PWD"
OUT_ABS="$ROOT/$OUT"

adb wait-for-device
# Let the emulator finish booting, then keep system "not responding" dialogs out of the way.
for i in $(seq 1 60); do
  [ "$(adb shell getprop sys.boot_completed | tr -d '\r')" = "1" ] && break
  sleep 2
done
sleep 20
adb shell settings put global window_animation_scale 0
adb shell settings put global transition_animation_scale 0
adb shell settings put global animator_duration_scale 0
adb shell settings put global hide_error_dialogs 1 || true
adb shell settings put secure anr_show_background 0 || true
adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS || true
adb shell input keyevent KEYCODE_HOME
adb install -r "$APK"
adb logcat -c

# A first cold start, to see that the app opens at all and how long it takes.
start=$(date +%s)
adb shell am start -W -n "$PKG/.MainActivity" | tee "$OUT/launch.txt"
sleep 15
adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS || true
adb exec-out screencap -p > "$OUT/00-cold-start.png"
echo "seconds until screenshot: $(( $(date +%s) - start ))" >> "$OUT/launch.txt"
adb shell dumpsys window | grep -E "mCurrentFocus" >> "$OUT/launch.txt" || true
adb shell am force-stop "$PKG"

cd "$OUT_ABS"
status=0
"$HOME/.maestro/bin/maestro" test "$ROOT/.maestro" --format junit --output report.xml \
  --debug-output "$OUT_ABS/debug" --flatten-debug-output || status=$?
cd "$ROOT"
adb exec-out screencap -p > "$OUT/99-last-screen.png" || true
adb logcat -d > /tmp/logcat-full.txt || true
grep -E "$PKG|ReactNativeJS|AndroidRuntime|FATAL|ANR in" /tmp/logcat-full.txt | tail -n 1500 > "$OUT/logcat.txt" || true
grep -E "FATAL EXCEPTION|AndroidRuntime: |ReactNativeJS.*(Error|Exception)|ANR in" /tmp/logcat-full.txt > "$OUT/crashes.txt" || true
# Keep only small debug files (screenshots and the command log).
find "$OUT/debug" -type f ! -name '*.png' ! -name 'commands*.json' -delete 2>/dev/null || true
echo "maestro exit: $status" > "$OUT/status.txt"
exit 0
