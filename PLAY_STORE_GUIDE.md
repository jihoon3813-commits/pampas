# HDONE Google Play Store 출시 가이드

이 문서는 HDONE 웹/앱 프로젝트(`d:\anti-gv\27. HDONE(팜파스)`)를 Android 앱(`.aab`)으로 빌드하고 Google Play Console에 등록·승인받기 위해 **개발자(사용자)가 직접 수행해야 하는 단계**를 정리한 가이드입니다.

---

## 1. 사전 준비 (PC 환경)

1. **Android Studio 설치**
   - [Android Studio 공식 사이트](https://developer.android.com/studio)에서 최신 버전을 다운로드하여 설치합니다.
   - 설치 시 **Android SDK**, **Android SDK Platform-Tools**, **JDK(Embedded JDK)**가 함께 설치됩니다.
2. **Convex 백엔드 배포 (신규 API 반영)**
   - 회원탈퇴(`/deleteAccount`), 내 상담/문의 조회(`/getMyRecords`), 푸시 토큰 및 알림함(`/registerPushToken`, `/getNotifications`)을 실제 서버에 반영하려면 터미널에서 아래 명령어를 실행하세요.
   ```powershell
   cd "d:\anti-gv\27. HDONE(팜파스)"
   npx convex deploy
   ```
3. **웹사이트 배포 (개인정보처리방침 & 계정 삭제 URL 활성화)**
   - Play Console에 입력할 `privacy.html`과 `account-deletion.html`이 외부에서 접속 가능하도록 기존 웹 호스팅(GitHub Pages 등)에 배포합니다.
   ```powershell
   npm run deploy
   ```

---

## 2. Firebase 푸시 알림(FCM) 연결 (선택이지만 심사 및 운영에 강력 권장)

1. [Firebase Console](https://console.firebase.google.com/)에서 새 프로젝트(예: `hdone-membership`)를 생성합니다.
2. **Android 앱 추가**를 클릭하고 아래 정보를 입력합니다.
   - Android 패키지 이름: `com.hdone.membership`
   - 앱 닉네임: `HDONE`
3. 생성된 **`google-services.json`** 파일을 다운로드하여 아래 경로에 복사합니다.
   - `d:\anti-gv\27. HDONE(팜파스)\android\app\google-services.json`
4. 동기화 실행:
   ```powershell
   npm run build:app
   ```

---

## 3. 앱 아이콘 및 스플래시 이미지 교체

현재 기본 Capacitor 아이콘/스플래시가 적용되어 있습니다. HDONE 공식 로고로 교체하세요.

1. Android Studio에서 `d:\anti-gv\27. HDONE(팜파스)\android` 폴더를 엽니다.
2. 좌측 프로젝트 트리에서 `app > res` 우클릭 → **New > Image Asset** 선택:
   - `Icon Type`: Launcher Icons (Adaptive and Legacy)
   - `Path`: HDONE 로고 PNG 이미지(`512x512` 이상 권장) 선택 → Next → Finish
3. 스플래시 이미지 교체:
   - `android/app/src/main/res/drawable/splash.png` (및 `drawable-port-*`, `drawable-land-*`) 파일을 HDONE 브랜드 스플래시 이미지로 교체하거나 `@capacitor/assets` 도구를 사용할 수 있습니다.

---

## 4. 서명된 출시용 AAB (Android App Bundle) 빌드

구글 플레이스토어는 `.apk`가 아닌 **서명된 `.aab` 파일**만 업로드할 수 있습니다.

1. 프로젝트 빌드 및 Android 동기화:
   ```powershell
   cd "d:\anti-gv\27. HDONE(팜파스)"
   npm run build:app
   npx cap open android
   ```
2. Android Studio가 열리고 Gradle Sync가 완료되면 상단 메뉴에서:
   - **Build > Generate Signed App Bundle / APK...** 클릭
   - **Android App Bundle** 선택 → Next
3. **Key store path**에서 **Create new...** 클릭하여 업로드 키(`.jks`)를 생성합니다.
   - **주의:** 생성한 `.jks` 파일과 비밀번호, Alias는 **반드시 안전하게 백업**하세요. 분실 시 추후 앱 업데이트가 어렵습니다.
4. Build Variants에서 **`release`** 선택 → **Finish** 클릭
5. 완료되면 아래 경로에 `.aab` 파일이 생성됩니다.
   - `android/app/release/app-release.aab`

---

## 5. Google Play Console 등록 체크리스트

1. **개발자 계정 등록**: [Google Play Console](https://play.google.com/console)에서 개발자 계정 등록 (최초 1회 \$25).
   - *참고:* 개인 개발자 신규 계정은 프로덕션 출시 전 **14일간 비공개 테스트(테스터 12명 이상)** 요건이 적용될 수 있습니다. 사업자(조직) 계정은 비공개 테스트 요건이 면제됩니다.
2. **앱 만들기**: 앱 이름 `HDONE`, 기본 언어 `한국어`, 무료 앱 선택.
3. **스토어 등록정보 (그래픽 에셋 준비)**:
   - 앱 아이콘: `512 x 512 px` (PNG)
   - 그래픽 이미지(Feature Graphic): `1024 x 500 px` (PNG/JPG)
   - 휴대전화 스크린샷: 최소 2장 이상 (홈 화면, 4대 서비스, 하단 독, MY 멤버십 카드 화면 권장)
4. **앱 콘텐츠 (심사 필수 항목)**:
   - **개인정보처리방침 URL**: 배포된 `https://<도메인>/privacy.html` 입력
   - **데이터 보안(Data Safety)**:
     - 수집 데이터: 이름, 이메일 주소, 전화번호, 주소(선택), 기기 또는 기타 ID(푸시 토큰)
     - **계정 삭제 URL**: 배포된 `https://<도메인>/account-deletion.html` 입력
   - **앱 액세스 권한**: 심사관이 로그인하여 MY 멤버십과 상담 내역을 확인할 수 있도록 체험용 계정 정보 제공 (`아이디: guest / 비밀번호: 1111`)
   - **광고**: 앱에 제3자 광고 SDK가 없으므로 "아니요" 선택
   - **콘텐츠 등급**: 설문 완료 (전체 이용가)
   - **타겟층**: 만 18세 이상(성인 대상 멤버십 서비스)
5. **AAB 업로드 및 심사 제출**:
   - 프로덕션(또는 비공개 테스트) 트랙에서 `app-release.aab` 업로드 후 검토 제출.
