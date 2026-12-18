const { load, check } = require('./harness');
const day = '2026-12-12';
const stage = load().ctx.RALLY_STAGES[7];
const words = stage.rounds.flatMap(round => round.words);
const seen = count => Object.fromEntries(words.slice(0, count).map(word => [word.id, day]));
// 스테이지를 끝까지 이어 듣는 '단어만' 모드에서 확인한다.
const open = store => { const app = load({ store: { course: '700', settings: { continuous: true }, ...store } }); app.click({ action: 'stage', index: '7' }); return app; };
// 머리말: 큰 제목에 ROUND 번호와 라운드 제목, 작은 줄에 STAGE 번호와 스테이지 제목.
const at = app => {
  const html = app.html();
  const round = /<h1><small>(ROUND \d+)<\/small> /.exec(html)?.[1];
  const stage = /<span>STAGE (\d+) [^<·]+?( · [^<]+)?<\/span>/.exec(html);
  return stage && round && `STAGE ${stage[1]} · ${round}${stage[2] || ''}`;
};

let app = open({ seen: seen(74) });
check('이어서 듣기 위치 안내', /ROUND 08 · 5번째 단어부터/.test(app.html()) && /이어서 듣기/.test(app.html()));
app.click({ action: 'stage-auto', index: '7' });
check('안 본 첫 단어부터 시작', at(app) === 'STAGE 08 · ROUND 08 · 스테이지 자동 75/100', at(app));

app = open({ seen: seen(74) });
app.click({ action: 'stage-auto', index: '7', restart: '1' });
check('처음부터를 누르면 1번째 단어', /ROUND 01 · 스테이지 자동 1\/100/.test(at(app)), at(app));

app = open({});
check('새 스테이지는 시작 버튼', /자동 학습 시작/.test(app.html()) && !/처음부터/.test(app.html()));
app.click({ action: 'stage-auto', index: '7' });
check('새 스테이지는 처음부터', /자동 1\/100/.test(at(app)), at(app));

app = open({ seen: seen(100) });
check('모두 본 스테이지는 처음부터 다시', !/이어서 듣기/.test(app.html()));
app = open({ seen: seen(100), lastByCourse: { 700: stage.rounds[2].id }, positions: { [stage.rounds[2].id]: 4 } });
app.click({ action: 'stage-auto', index: '7' });
check('다시 듣다 멈춘 카드부터', /ROUND 03 · 스테이지 자동 25\/100/.test(at(app)), at(app));

app = open({ seen: seen(74), positions: { [stage.rounds[7].id]: 3 } });
check('라운드 목록도 이어하기', new RegExp(`data-round="${stage.rounds[7].id}" data-resume="1"`).test(app.html()));
app.click({ action: 'learn', round: stage.rounds[7].id, resume: '1' });
check('라운드는 멈춘 카드부터', /<span>4 \/ 10<\/span>/.test(app.html()));
