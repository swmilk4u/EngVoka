const { load, check } = require('./harness');
const day = '2026-12-12';
const text = app => app.strip().replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

let app = load();
check('기록이 없으면 0단어', /0 \/ 1,000 단어 0%/.test(text(app)), text(app));
const current = app => /strip-stage current[^>]*data-index="(\d+)"/.exec(app.strip())?.[1];
check('단어 상황과 퀴즈 상황을 함께 표시', /단어 상황.*퀴즈 상황 0 \/ 100 라운드 0%.*S1 S2 /.test(text(app)), text(app));
check('첫 위치는 S1', current(app) === '0', current(app));
check('전체 코스는 겹치는 단어를 뺀 1,900단어', /전체 코스 0 \/ 1,900 단어/.test(text(app)), text(app));

const first = app.ctx.RALLY_STAGES[0].rounds[0];
app.click({ action: 'learn', round: first.id });
check('학습 머리말에 스테이지·라운드 제목', new RegExp(`<h1><small>ROUND 01</small> ${first.label}</h1><span>STAGE 01 ${app.ctx.RALLY_STAGES[0].title}</span>`).test(app.html()), /practice-title[^\n]+/.exec(app.html())?.[0]);
check('카드를 보면 바로 1단어 증가', /1 \/ 1,000 단어 0\.1%/.test(text(app)), text(app));
app.click({ action: 'study-next' });
check('다음 카드에서 2단어', /2 \/ 1,000 단어 0\.2%/.test(text(app)) && /S1 [^"]+2\/100단어/.test(app.strip()), text(app));

const other = app.ctx.RALLY_STAGES[4].rounds[2];
app.click({ action: 'learn', round: other.id });
check('학습 중인 스테이지 S5 강조', current(app) === '4', current(app));
check('현재 스테이지 칸 강조는 하나', app.strip().match(/strip-stage current/g)?.length === 1);
for (const nav of ['home', 'stages', 'library', 'mistakes', 'studio']) {
  app.click({ nav });
  check(`${nav} 화면에도 표시`, /3 \/ 1,000 단어/.test(text(app)), text(app));
}

app.click({ action: 'stage', index: '7' });
check('S8을 누르면 8스테이지로 이동', /<h1>08\. /.test(app.html()) && current(app) === '7', current(app));
app.click({ nav: 'home' });
check('홈으로 가면 다시 이어서 할 스테이지 강조', current(app) === '4', current(app));

// 같은 단어를 700과 800 복습에서 모두 봐도 전체 코스에는 한 번만 센다.
const review = app.ctx.RALLY_800_STAGES[0].rounds.find(round => !round.isNew).words[0];
app = load({ store: { course: '800', seen: { [review.id]: day, [review.audioId]: day, gone: day } } });
check('코스 안에서는 1단어', /1 \/ 1,000 단어/.test(text(app)), text(app));
check('전체 코스 중복 제거', /전체 코스 1 \/ 1,900 단어/.test(text(app)), text(app));

const seen = Object.fromEntries(app.ctx.RALLY_STAGES.flatMap(s => s.rounds.flatMap(r => r.words.map(w => [w.id, day]))));
app = load({ store: { course: '700', seen } });
check('모두 보면 100%', /1,000 \/ 1,000 단어 100%/.test(text(app)), text(app));
delete seen[review.audioId];
app = load({ store: { course: '700', seen } });
check('하나 남으면 99.9%', /999 \/ 1,000 단어 99\.9%/.test(text(app)), text(app));

// 퀴즈 줄
const passed = Object.fromEntries(app.ctx.RALLY_STAGES[1].rounds.slice(0, 3).map(round => [round.id, 8]));
app = load({ store: { course: '700', seen, rounds: { ...passed, '1-1': 7 } } });
check('통과한 라운드만 센다', /3 \/ 100 라운드 3%/.test(text(app)), text(app));
const quizRow = () => /strip-bars quizzes[\s\S]*?<\/div>/.exec(app.strip())[0];
check('S2 퀴즈 막대 30%', /data-action="quiz-stage" data-index="1"[^>]*><i><b style="width:30%"/.test(quizRow()), quizRow());
check('풀었지만 미통과인 라운드는 연한 막대', /data-index="0"[^>]*><i><b style="width:0%"><\/b><b class="tried" style="width:10%">/.test(quizRow()), quizRow());
check('통과만 있으면 연한 막대 없음', quizRow().match(/class="tried"/g)?.length === 1, quizRow());
check('평소에는 단어 줄을 강조', !/current/.test(quizRow()));
app.click({ action: 'quiz-stage', index: '1' });
check('퀴즈 칸을 누르면 퀴즈 목록', /id="quiz-stage-1"/.test(app.html()) && /strip-stage current" data-action="quiz-stage" data-index="1"/.test(quizRow()) && /quiz-stage panel current/.test(app.html()));
app.click({ nav: 'quizzes' });
check('메뉴로 다시 들어가면 강조 해제', !/quiz-stage panel current/.test(app.html()));
