# TOEIC 700→800→900→990 로드맵 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 900·990 코스, 영어→한글 뜻→예문 읽기, 홈 레벨 로드맵을 더한다.

**Architecture:** 정적 사이트 그대로. 코스 데이터는 800과 같은 "내용 파일 + 코스 조립 파일" 구조로 900·990을 더한다. 발음은 edge-tts로 만든 MP3를 base64로 담은 `assets/voice/*.js`. 한글 뜻 소리는 `ko-NN.js`에 원래 단어의 audioId를 키로 담는다.

**Tech Stack:** 바닐라 JS, Python 3.13 + edge-tts 7.2.7, ffmpeg 8, Node(테스트용 vm 하네스)

**Spec:** `docs/superpowers/specs/2026-12-13-toeic-900-roadmap-design.md`

## Global Constraints
- 기존 700·800 단어 데이터와 영어 소리 파일(`stage-01.js`~`stage-20.js`)은 바꾸지 않는다.
- 기존 사용자 데이터(rounds, wrong, srs, positions, pointsByCourse, 동기화)는 그대로 읽혀야 한다.
- 코스: '700', '800', '900', '990'. 묶음 번호: 900 = 21~30, 990 = 31~40.
- 소리 형식: MP3 24kHz 모노, 앞뒤 무음 제거, 항목 형식 `"id":[[base64, 길이초], [base64, 길이초]]`(단어, 예문). 한글 파일은 `"audioId":[base64, 길이초]`.
- 영어 목소리·한국어 목소리는 사용자가 샘플을 듣고 고른 것으로 고정한다.
- 자동 학습 구성 값: 'full'(영어+한글 뜻+예문, 기본), 'both'(영어+예문), 'word'(영어만). 저장된 'both'는 한 번 'full'로 옮긴다.

## Review Focus
- 한글 소리 파일이 없는 단어(생성 실패): 자동 학습이 멈추지 않고 한글 단계만 건너뛴다. → Task 2 테스트
- 예전 기록의 `course`가 '900'·'990'이 아닌 이상한 값: 700으로 연다. → Task 3 테스트
- 990 코스를 연 상태에서 로그아웃·동기화 병합: `pointsByCourse`에 새 코스 점수가 보존된다. → Task 3 테스트
- 로드맵에서 모든 코스를 달성한 사용자: "다음 단계" 대신 완료 문구가 나온다. → Task 5 테스트
- 복습 라운드 단어(다른 코스 단어 재사용)의 한글 소리: 원래 단어의 audioId로 찾는다. → Task 2 테스트

---

### Task 1: 발음 생성 도구와 목소리 고르기

**Files:**
- Create: `tools/voice/build_voice.py`, `tools/voice/README.md`

**Interfaces:**
- Produces: `python tools/voice/build_voice.py en --bank 21 --source 900` (영어 단어+예문 → `assets/voice/stage-21.js`), `python tools/voice/build_voice.py ko --bank 1` (한글 뜻 → `assets/voice/ko-01.js`), `python tools/voice/build_voice.py sample` (후보 목소리 샘플 MP3를 임시 폴더에 생성)
- 단어 목록은 Node로 코스 데이터를 읽어 JSON으로 넘긴다(`tools/voice/export_words.js <bank>` → `[{audioId, en, example, ko}]`).

- [ ] Step 1: `export_words.js`가 묶음 1의 첫 항목으로 `{audioId:'1-1-1', en:'agenda', ...}`를 내는지 확인
- [ ] Step 2: `build_voice.py` 작성: edge-tts 생성 → ffmpeg `silenceremove`(앞뒤) → `-ar 24000 -ac 1 -b:a 80k` → base64 + 길이(ffprobe) → JS 파일. 동시 실행 4개, 실패 항목은 3번 재시도 후 목록으로 보고
- [ ] Step 3: 샘플 생성: 기존 단어 3개(agenda, attend, be in charge of)를 en-US Jenny/Aria/Ava/Emma/Guy/Andrew로, 한글 뜻 3개를 SunHi/InJoon/Hyunsu로. 기존 소리도 같은 폴더에 꺼내 둔다
- [ ] Step 4: **사용자에게 들려 주고 영어·한국어 목소리를 확정받는다**(멈춤 지점)
- [ ] Step 5: 고른 목소리를 스크립트 기본값으로 고정하고 커밋

### Task 2: 한글 뜻 읽기 (700·800)

**Files:**
- Modify: `assets/audio-loader.js`, `app.js`, `index.html`
- Create: `assets/voice/ko-01.js`~`ko-20.js`, `tests/harness.js`, `tests/meaning-audio.test.js`

**Interfaces:**
- Consumes: Task 1 `build_voice.py ko`
- Produces: `RALLY_PRONUNCIATION.get(audioId, 'meaning')` → `{base64, duration}`; 묶음 번호는 audioId 첫 숫자, 파일은 `ko-NN.js`, 등록은 `RALLY_PRONUNCIATION.registerMeaning(bank, entries)`

- [ ] Step 1: 테스트 작성(`tests/meaning-audio.test.js`, 실제 app.js를 vm 하네스에서 실행):
  - 자동 학습 구성 기본값이 'full'이고, 저장된 'both'가 'full'로 바뀐다
  - 'full'일 때 카드 재생 순서가 `['word','meaning','example']`
  - 'meaning' 소리를 못 찾으면 그 단계만 건너뛰고 다음 단계로 간다(일시 정지되지 않음)
  - 800 복습 단어는 원래 700 단어의 audioId로 한글 소리를 찾는다
- [ ] Step 2: 실패 확인 `node tests/meaning-audio.test.js`
- [ ] Step 3: 구현: audio-loader에 meaning 로딩, `playStudy`의 parts 계산, 설정 select에 세 항목, 상태 문구 "단어 → 뜻 → 예문 → 다음 카드", 카드의 "뜻 듣기" 버튼(`data-kind="meaning"`)
- [ ] Step 4: 테스트 통과 확인
- [ ] Step 5: `ko-01`~`ko-20` 생성(묶음 1~10은 700 단어 전체, 11~20은 800 새 표현). 누락 0개 확인
- [ ] Step 6: 커밋, 푸시, 배포 사이트에서 실제로 영어→한글→예문이 재생되는지 확인

### Task 3: 코스 4개로 일반화

**Files:**
- Modify: `app.js`, `index.html`(코스 전환 버튼), `styles.css`
- Test: `tests/courses.test.js`

**Interfaces:**
- Produces: `courseOrder = ['700','800','900','990']`; `courses[score]`는 기존과 같은 `{stages, rounds, words}`. 900·990 데이터가 없으면 그 코스는 버튼에 나오지 않는다(Task 4·6 전에도 앱이 동작).

- [ ] Step 1: 테스트: 저장된 course가 'abc'면 '700'; '900' 저장값은 900 데이터가 있으면 유지; `pointsByCourse`에 '900'·'990' 키가 0으로 생기고 기존 값 보존; 코스 전환 버튼 개수 = 데이터가 있는 코스 수
- [ ] Step 2: 실패 확인
- [ ] Step 3: 구현: courses 목록, data.course 검증, pointsByCourse 기본값, 헤더 버튼, 홈 소개 문구(코스별), 퀴즈 유형(900·990은 `['context','sentence-listening','cloze','sentence-listening','reverse']`)
- [ ] Step 4: 통과 확인, 기존 `srs-test`·`sync-test` 시나리오도 통과 확인
- [ ] Step 5: 커밋

### Task 4: 900 코스 내용과 발음

**Files:**
- Create: `advanced-900-content.js`(형식은 `advanced-content.js`와 동일, 전역 `RALLY_900_CONTENT`), `course-900.js`(전역 `RALLY_900_STAGES`), `assets/voice/stage-21.js`~`stage-30.js`, `ko-21.js`~`ko-30.js`
- Modify: `index.html`(스크립트 순서), `app.js`(courses에 900 연결)
- Test: `tests/course-900.test.js`

**Interfaces:**
- Produces: `RALLY_900_STAGES[i].rounds` = 새 표현 3라운드(id `{21+i}-1..3`) + 800 새 표현 3라운드 + 700 뒤쪽 4라운드(id `{21+i}-4..10`). 재사용 단어는 `audioId`가 원래 단어 id.

- [ ] Step 1: 테스트: 10스테이지 × 10라운드 × 10단어; 새 표현 300개가 서로·700·800과 영어 철자 중복 없음; 모든 예문에 `[표시]`가 정확히 1개, 표시 안 내용이 단어(또는 활용형); 모든 단어에 소리 항목 존재
- [ ] Step 2: 실패 확인
- [ ] Step 3: 900 새 표현 300개 작성(스테이지별 주제 10개 × 30개, 900점대 기준: Part 7 고급 어휘, 바꿔 말하기 표현, 격식 동사·구문)
- [ ] Step 4: `course-900.js` 조립, index.html·app.js 연결
- [ ] Step 5: 발음 생성(stage-21~30, ko-21~30), 테스트 통과 확인
- [ ] Step 6: 커밋, 푸시

### Task 5: 홈 레벨 로드맵

**Files:**
- Modify: `app.js`(home), `styles.css`
- Test: `tests/roadmap.test.js`

**Interfaces:**
- Produces: `courseProgress(score) → {cleared:number, total:100, achieved:boolean}`

- [ ] Step 1: 테스트: 통과 라운드 46개면 "46%"; 100개면 "달성"과 다음 코스 버튼; 지금 코스의 "다음 단계" 버튼이 추천 라운드 id를 가리킴; 모든 코스 달성 시 완료 문구
- [ ] Step 2: 실패 확인
- [ ] Step 3: 구현(설계 문서의 스케치 배치, 기존 홈 패널 스타일)
- [ ] Step 4: 통과 확인, 커밋, 푸시, 배포 사이트에서 화면 확인(PC·폰 폭)

### Task 6: 990 코스 내용과 발음

**Files:**
- Create: `advanced-990-content.js`(`RALLY_990_CONTENT`), `course-990.js`(`RALLY_990_STAGES`), `stage-31.js`~`stage-40.js`, `ko-31.js`~`ko-40.js`
- Modify: `index.html`, `app.js`
- Test: `tests/course-990.test.js`

**Interfaces:**
- Produces: `RALLY_990_STAGES[i].rounds` = 새 표현 3라운드(id `{31+i}-1..3`) + 900 새 표현 3라운드 + 800 새 표현 3라운드 + 700 마지막 1라운드(id `{31+i}-4..10`)

- [ ] Step 1~6: Task 4와 같은 순서(중복 검사 대상에 900 포함, 만점권 기준: 드문 고급 어휘, 미묘한 동의어, 계약서·공문 표현)

### Task 7: 마무리 확인
- [ ] 배포 사이트에서 네 코스 전환, 로드맵, 990 라운드 학습·퀴즈, 자동 학습 순서, 로그인 동기화 확인
- [ ] `SUPABASE_SETUP.md` 옆에 발음 만드는 법은 `tools/voice/README.md`로 안내
