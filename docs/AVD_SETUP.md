# AVD 테스트 세팅 가이드 (expo run:android)

> 작성일: 2026-07-06  
> 환경: Windows 11 / Android Studio Flamingo 이상 / Node 24

---

## 사전 점검 결과 (자동 수정 완료)

| 항목 | 상태 | 조치 |
|------|------|------|
| Node.js v24 | ✅ | - |
| Expo CLI 57 | ✅ | - |
| Android SDK (`ANDROID_HOME`) | ✅ | - |
| `platform-tools` / `emulator` PATH | ✅ | - |
| AVD `testbuild` (android-37.1 x86_64) | ✅ | - |
| `JAVA_HOME` | ✅ 자동 설정 | `C:\Program Files\Android\Android Studio\jbr` |
| `app.json` adaptiveIcon foregroundImage | ✅ 자동 수정 | `./assets/icon.png` 추가 |
| `.env.local` (에뮬레이터 API URL) | ✅ 자동 생성 | `http://10.0.2.2:8000/api` |
| `node_modules` | ❌ 미설치 | 아래 Step 2 |
| 백엔드 `.env` | ❌ 미생성 | 아래 Step 1 |

---

## Step 0 — 터미널 재시작

`JAVA_HOME` 환경 변수가 현재 세션에는 아직 적용되지 않았습니다.  
**기존 터미널을 모두 닫고 새 PowerShell/cmd 창을 열어 진행하세요.**

```powershell
# 적용 확인
echo $env:JAVA_HOME
java -version
```

`C:\Program Files\Android\Android Studio\jbr` 와 `openjdk 21.0.10` 이 출력되면 OK.

---

## Step 1 — 백엔드 설정

### 1-1. `.env` 파일 생성

`backend/` 폴더에 `.env` 파일을 생성합니다.  
MySQL과 Redis가 로컬에서 실행 중이라고 가정합니다.

```
# backend/.env
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=readlog
MYSQL_PASSWORD=YOUR_MYSQL_PASSWORD
MYSQL_DB=readlog_dev

REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

APP_ENV=development

ALADIN_API_KEY=YOUR_ALADIN_KEY   # 책 검색 기능 사용 시 필요, 없으면 빈값 가능
```

> ⚠️ MySQL · Redis 서버가 실행 중이어야 합니다.

### 1-2. Python 가상환경 + 패키지 설치

```powershell
cd C:\workspaces\readlog_v.3\ReadLog\backend

python -m venv .venv
.\.venv\Scripts\Activate.ps1

pip install -r requirements.txt
```

### 1-3. 백엔드 서버 실행

```powershell
# backend/ 폴더에서
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

> `--host 0.0.0.0` 필수 — AVD(에뮬레이터)에서 호스트 PC로 접근할 수 있도록 모든 인터페이스에서 수신해야 합니다.

헬스체크:
```powershell
# 브라우저 또는 PowerShell에서
Invoke-WebRequest http://localhost:8000/health
```

---

## Step 2 — 프론트엔드 패키지 설치

```powershell
cd C:\workspaces\readlog_v.3\ReadLog\frontend
npm install
```

> `node_modules`가 없어 설치가 필요합니다. 약 2~3분 소요.

---

## Step 3 — AVD 시작

Android Studio의 Device Manager 또는 터미널에서 실행합니다.

**방법 A — 터미널 (권장)**
```powershell
# 백그라운드로 에뮬레이터 시작
Start-Process "$env:LOCALAPPDATA\Android\Sdk\emulator\emulator.exe" -ArgumentList "-avd testbuild" -NoNewWindow
```

**방법 B — Android Studio**  
`Tools → Device Manager → testbuild → ▶ Run` 클릭

에뮬레이터가 완전히 부팅될 때까지 대기 후 확인:
```powershell
adb devices
# emulator-5554   device  ← 이렇게 나오면 준비 완료
```

---

## Step 4 — expo run:android

```powershell
cd C:\workspaces\readlog_v.3\ReadLog\frontend
npx expo run:android
```

최초 실행 시 `android/` 네이티브 프로젝트를 자동 생성(prebuild)하고 Gradle 빌드를 수행합니다.  
**첫 빌드는 5~10분 소요**됩니다 (Gradle 의존성 다운로드).

이후 재빌드는 1~2분 내외입니다.

---

## API URL 작동 원리

| 환경 | URL | 이유 |
|------|-----|------|
| 실기기 / Expo Go | `http://192.168.x.x:8000/api` | 같은 Wi-Fi의 PC IP |
| AVD 에뮬레이터 | `http://10.0.2.2:8000/api` | AVD가 호스트 PC를 가리키는 예약 IP |
| 실 서버 배포 | `https://api.example.com/api` | - |

현재 `.env.local`에 `http://10.0.2.2:8000/api`로 설정되어 있습니다.

---

## 자주 발생하는 오류

### `SDK location not found`
```
android/local.properties 파일이 없을 때 발생
```
**해결**: `android/` 폴더 내 `local.properties` 파일 생성 (prebuild 후 자동 생성되지만 실패하면 수동 생성)
```
sdk.dir=C\:\\Users\\USER\\AppData\\Local\\Android\\Sdk
```

### `JAVA_HOME is not set`
터미널을 완전히 재시작한 후 재시도.

### `adb: command not found`
```powershell
$env:PATH += ";$env:LOCALAPPDATA\Android\Sdk\platform-tools"
```

### `Gradle build failed` — 네트워크 오류
Gradle 캐시를 삭제 후 재시도:
```powershell
Remove-Item "$env:USERPROFILE\.gradle\caches" -Recurse -Force
```

### 앱이 뜨지만 API 오류 (Network Error)
1. 백엔드가 `--host 0.0.0.0`으로 실행 중인지 확인
2. Windows 방화벽에서 포트 8000 허용 확인:
   ```powershell
   netsh advfirewall firewall add rule name="ReadLog Backend" dir=in action=allow protocol=TCP localport=8000
   ```

### `Could not connect to development server`
Metro Bundler가 실행 중인지 확인. `expo run:android`는 자동으로 Metro를 시작하지만,  
분리 실행 시:
```powershell
npx expo start --dev-client
```

---

## 전체 실행 순서 요약

```
[터미널 1] 백엔드
cd ReadLog/backend
.\.venv\Scripts\Activate.ps1
uvicorn main:app --host 0.0.0.0 --port 8000 --reload

[터미널 2] 에뮬레이터 (이미 켜져 있으면 생략)
& "$env:LOCALAPPDATA\Android\Sdk\emulator\emulator.exe" -avd testbuild

[터미널 3] 프론트엔드
cd ReadLog/frontend
npx expo run:android
```
