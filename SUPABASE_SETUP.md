# Supabase 로그인 설정 안내

Google 로그인으로 PC와 핸드폰에서 같은 학습 기록을 쓰기 위한 설정이에요.
코드는 이미 들어가 있어요. `supabase-config.js`가 비어 있는 동안에는 로그인 버튼이 숨겨지고, 지금처럼 기기에만 저장돼요.

순서대로 진행하세요. 괄호 안 주소는 이 프로젝트 기준이에요.

---

## 1. GitHub Pages 켜기

1. GitHub 저장소 → **Settings → Pages**
2. Source: **Deploy from a branch**, Branch: `main` / `/(root)` → **Save**
3. 1~2분 뒤 `https://swmilk4u.github.io/EngVoka/`가 열리는지 확인

## 2. Supabase 프로젝트 만들기

1. https://supabase.com 가입 → **New project**
2. 이름: 아무거나 (예: `engvoka`), Region: **Northeast Asia (Seoul)**
3. Database password는 직접 정하고 따로 보관 (앱에는 쓰지 않아요)
4. 만들어지면 **SQL Editor** → 새 쿼리에 [`supabase/schema.sql`](supabase/schema.sql) 내용을 붙여 넣고 **Run**
   - 학습 기록 표(`progress`)와 "자기 기록만 읽고 쓰기" 보안 규칙이 만들어져요.

## 3. Google 로그인용 OAuth 클라이언트 만들기

1. https://console.cloud.google.com → 새 프로젝트 만들기
2. **API 및 서비스 → OAuth 동의 화면**(Google Auth Platform)
   - 사용자 유형: **외부**, 앱 이름: `Word Rally`, 지원 이메일 입력 → 저장
3. **사용자 인증 정보 → 사용자 인증 정보 만들기 → OAuth 클라이언트 ID**
   - 애플리케이션 유형: **웹 애플리케이션**
   - 승인된 JavaScript 원본: `https://swmilk4u.github.io`
   - 승인된 리디렉션 URI: `https://<프로젝트ID>.supabase.co/auth/v1/callback`
     - `<프로젝트ID>`는 Supabase의 Google 설정 화면(4단계)에 그대로 나와 있어요. 복사해서 쓰세요.
4. 만들어진 **클라이언트 ID**와 **클라이언트 보안 비밀번호**를 복사

> 동의 화면이 "테스트" 상태면 테스트 사용자로 등록한 계정만 로그인할 수 있어요.
> 다른 사람도 쓰게 하려면 **앱 게시(프로덕션으로 전환)**를 눌러 주세요.

## 4. Supabase에 Google 연결

1. Supabase → **Authentication → Sign In / Providers → Google**
2. **Enable**을 켜고, 3단계의 클라이언트 ID와 보안 비밀번호를 붙여 넣고 저장
3. **Authentication → URL Configuration**
   - Site URL: `https://swmilk4u.github.io/EngVoka/`
   - Redirect URLs에 같은 주소 `https://swmilk4u.github.io/EngVoka/` 추가

## 5. 앱에 연결 정보 넣기

1. Supabase → **Project Settings → API** (또는 **Data API / API Keys**)
2. **Project URL**과 **anon public** 키(또는 publishable 키)를 복사
3. Claude에게 두 값을 알려 주면 `supabase-config.js`에 넣고 커밋·푸시해요.
   - anon/publishable 키는 공개해도 되는 키예요. 실제 보호는 2단계의 보안 규칙이 해요.
   - **service_role / secret 키는 절대 넣거나 공유하지 마세요.**

---

## 동작 방식

- **로그인 안 함:** 지금처럼 이 기기에만 저장
- **처음 로그인:** 이 기기 기록을 계정으로 올려요. 계정에 기록이 있으면 둘을 합쳐요
  (라운드는 높은 점수, 복습 일정은 더 진행된 단계, 본 단어·오답은 모두 포함)
- **로그인한 뒤:** 학습할 때마다 1.5초 뒤 계정에 저장. 앱으로 돌아올 때마다 더 최신 기록을 받아와요
- **다른 계정으로 로그인:** 그 계정 기록으로 바꿔요 (계정끼리 섞지 않아요)
- **Supabase 무료 프로젝트가 일시 정지되면:** 동기화만 멈추고 기기 저장은 계속돼요.
  Supabase 대시보드에서 **Restore**를 누르면 다시 켜져요
