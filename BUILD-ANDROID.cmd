@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"

if not defined ANDROID_HOME if exist "%LOCALAPPDATA%\Android\Sdk" set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
if not defined JAVA_HOME if exist "%ProgramFiles%\Android\Android Studio\jbr\bin\java.exe" set "JAVA_HOME=%ProgramFiles%\Android\Android Studio\jbr"
if not defined JAVA_HOME if exist "%LOCALAPPDATA%\Android\jdk-21\bin\java.exe" set "JAVA_HOME=%LOCALAPPDATA%\Android\jdk-21"

echo ==================================================
echo  HDONE Android Build Helper (Debug APK / Release AAB)
echo ==================================================
echo  1) 테스트용 Debug APK 빌드 (개발 DB: modest-gnat-340)
echo  2) 출시용 Release AAB 빌드 (운영 DB: unique-panda-155)
echo.
set /p CHOICE=번호를 선택하세요 (기본값 1): 
if "%CHOICE%"=="" set CHOICE=1

if "%CHOICE%"=="2" (
  call npm run aab:release || goto :error
  echo.
  echo [완료] 출시용 AAB 빌드가 완료되었습니다.
  if exist "%CD%\android\app\build\outputs\bundle\release\app-release.aab" (
    explorer /select,"%CD%\android\app\build\outputs\bundle\release\app-release.aab"
  )
) else (
  call npm run apk:debug || goto :error
  echo.
  echo [완료] 테스트용 APK 빌드가 완료되었습니다.
  if exist "%CD%\android\app\build\outputs\apk\debug\app-debug.apk" (
    explorer /select,"%CD%\android\app\build\outputs\apk\debug\app-debug.apk"
  )
)
pause
exit /b 0

:error
echo.
echo [중단] Android Studio(JDK 21 + Android SDK) 설치 및 환경 변수를 확인해 주세요.
pause
exit /b 1
