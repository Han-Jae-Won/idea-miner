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

trap 'adb logcat -d > check/logcat.txt || true' EXIT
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
