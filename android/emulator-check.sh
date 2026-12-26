#!/usr/bin/env bash
# 에뮬레이터에서 테스트를 돌리고 화면을 찍는다 (.github/workflows/android.yml 에서 실행)
set -euo pipefail
app=com.hanjaewon.ideaminer
mkdir -p check
shot() { adb exec-out screencap -p > "check/$1.png"; }
open_app() {
  adb shell am force-stop $app
  adb shell am start -W -n $app/.MainActivity
  sleep "$1"
}

# 끝나면 실패 원인을 실행 기록에 남긴다: 무엇이 화면 맨 앞에 있었는지, 응답이 없던 앱이 있었는지
report() {
  kill "$watcher" || true
  adb logcat -d > check/logcat.txt || true
  echo "== 화면 맨 앞에 있던 창"
  uniq check/focus.txt || true
  echo "== 응답이 없던 앱"
  grep -E "ANR in" check/logcat.txt || echo "없음"
}
while sleep 3; do adb shell dumpsys window | grep mCurrentFocus || true; done > check/focus.txt 2>&1 &
watcher=$!
trap report EXIT

# 갓 켜진 에뮬레이터는 다른 앱의 "응답하지 않음" 창이 우리 앱을 가릴 수 있어 띄우지 않게 한다.
# 우리 앱이 멈추면 창 대신 앱이 꺼지므로 테스트는 그대로 실패한다
adb shell settings put global hide_error_dialogs 1
adb shell wm dismiss-keyguard
./gradlew --no-daemon connectedReleaseAndroidTest

# 테스트가 끝나면 앱이 지워지므로 다시 설치한다
adb install -r app/build/outputs/apk/release/app-release.apk
open_app 15
shot light
adb shell cmd uimode night yes
open_app 10
shot dark
adb shell cmd uimode night no
adb shell svc wifi disable
adb shell svc data disable
sleep 5
open_app 8
shot offline
