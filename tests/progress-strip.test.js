const { load, check } = require('./harness');
const day = '2026-12-12';
const text = app => app.strip().replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

let app = load();
check('기록이 없으면 0단어', /0 \/ 1,000단어 0%/.test(text(app)), text(app));
const current = app => /strip-stage current[^>]*data-index="(\d+)"/.exec(app.strip())?.[1];
check('왼쪽은 진행 상황으로만 표기', /^진행 상황 S1 S2 /.test(text(app).trim()) && !/STAGE|ROUND/.test(text(app)), text(app));
check('첫 위치는 S1', current(app) === '0', current(app));
check('전체 코스는 겹치는 단어를 뺀 1,900단어', /전체 코스 0 \/ 1,900단어/.test(text(app)), text(app));

const first = app.ctx.RALLY_STAGES[0].rounds[0];
app.click({ action: 'learn', round: first.id });
check('카드를 보면 바로 1단어 증가', /1 \/ 1,000단어 0\.1%/.test(text(app)), text(app));
app.click({ action: 'study-next' });
check('다음 카드에서 2단어', /2 \/ 1,000단어 0\.2%/.test(text(app)) && /스테이지 1 바로가기: [^"]+2\/100단어/.test(app.strip()), text(app));

const other = app.ctx.RALLY_STAGES[4].rounds[2];
app.click({ action: 'learn', round: other.id });
check('학습 중인 스테이지 S5 강조', current(app) === '4', current(app));
check('현재 스테이지 칸 강조는 하나', app.strip().match(/strip-stage current/g)?.length === 1);
for (const nav of ['home', 'stages', 'library', 'mistakes', 'studio']) {
  app.click({ nav });
  check(`${nav} 화면에도 표시`, /3 \/ 1,000단어/.test(text(app)), text(app));
}

app.click({ action: 'stage', index: '7' });
check('S8을 누르면 8스테이지로 이동', /<h1>08\. /.test(app.html()) && current(app) === '7', current(app));
app.click({ nav: 'home' });
check('홈으로 가면 다시 이어서 할 스테이지 강조', current(app) === '4', current(app));

// 같은 단어를 700과 800 복습에서 모두 봐도 전체 코스에는 한 번만 센다.
const review = app.ctx.RALLY_800_STAGES[0].rounds.find(round => !round.isNew).words[0];
app = load({ store: { course: '800', seen: { [review.id]: day, [review.audioId]: day, gone: day } } });
check('코스 안에서는 1단어', /1 \/ 1,000단어/.test(text(app)), text(app));
check('전체 코스 중복 제거', /전체 코스 1 \/ 1,900단어/.test(text(app)), text(app));

const seen = Object.fromEntries(app.ctx.RALLY_STAGES.flatMap(s => s.rounds.flatMap(r => r.words.map(w => [w.id, day]))));
app = load({ store: { course: '700', seen } });
check('모두 보면 100%', /1,000 \/ 1,000단어 100%/.test(text(app)), text(app));
delete seen[review.audioId];
app = load({ store: { course: '700', seen } });
check('하나 남으면 99.9%', /999 \/ 1,000단어 99\.9%/.test(text(app)), text(app));
