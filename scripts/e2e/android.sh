#!/usr/bin/env bash
# Runs inside the Android emulator job: installs the app, runs the Maestro flows,
# saves screenshots, the report and any crash lines from the device log.
set -u
OUT="${1:-e2e-results/android}"
APK="${2:-android/app/build/outputs/apk/release/app-release.apk}"
mkdir -p "$OUT"
adb wait-for-device
adb shell settings put global window_animation_scale 0
adb shell settings put global transition_animation_scale 0
adb shell settings put global animator_duration_scale 0
adb install -r "$APK"
adb logcat -c
ROOT="$PWD"
cd "$OUT"
status=0
"$HOME/.maestro/bin/maestro" test "$ROOT/.maestro" --format junit --output report.xml || status=$?
cd "$ROOT"
adb logcat -d | tail -n 4000 > "$OUT/logcat.txt" || true
grep -E "FATAL EXCEPTION|AndroidRuntime|ReactNativeJS.*(Error|Warning)|ReactNative.*Exception" "$OUT/logcat.txt" > "$OUT/crashes.txt" || true
adb shell dumpsys window | grep -E "mCurrentFocus|navigationBar" > "$OUT/window.txt" || true
echo "maestro exit: $status" > "$OUT/status.txt"
exit 0
