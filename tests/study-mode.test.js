const { load, check } = require('./harness');
const day = '2026-12-12';
const [s1, s2] = load().ctx.RALLY_STAGES;
const [r1, r2] = s1.rounds;
// 머리말: 큰 제목에 ROUND 번호와 라운드 제목, 작은 줄에 STAGE 번호와 스테이지 제목.
const at = app => {
  const html = app.html();
  const round = /<h1><small>(ROUND \d+)<\/small> /.exec(html)?.[1];
  const stage = /<span>STAGE (\d+) [^<·]+?( · [^<]+)?<\/span>/.exec(html);
  return stage && round && `STAGE ${stage[1]} · ${round}${stage[2] || ''}`;
};
const pressed = app => /data-mode="(\w+)" aria-pressed="true"/.exec(app.html())?.[1];
const start = (continuous, click = { action: 'learn', round: r1.id }) => { const app = load({ store: { course: '700', settings: { continuous, autoplay: false } } }); app.click(click); return app; };
const finish = app => { for (let i = 0; i < 10; i++) app.click({ action: 'study-next' }); };
const solve = (app, round) => {
  for (let i = 0; i < 10; i++) {
    app.click({ action: 'answer', word: round.words.find(word => app.html().includes(`data-word="${word.id}"`)).id });
    app.click({ action: 'quiz-next' });
  }
};

(async () => {
  let app = start(false);
  check('기본은 10단어 + 퀴즈', pressed(app) === 'quiz', pressed(app));
  finish(app);
  check('10단어 뒤 퀴즈', /quiz-card/.test(app.html()));
  solve(app, r1);
  check('직접 넘긴 학습은 다음도 직접', new RegExp(`data-action="learn" data-round="${r2.id}"`).test(app.html()));

  app = start(true);
  check('단어만 모드 표시', pressed(app) === 'words', pressed(app));
  finish(app);
  check('단어만이면 퀴즈 없이 다음 라운드', at(app) === 'STAGE 01 · ROUND 02', at(app));
  app.click({ action: 'study-mode', mode: 'quiz' });
  check('학습 중 전환해도 같은 카드', at(app) === 'STAGE 01 · ROUND 02' && pressed(app) === 'quiz' && app.data().settings.continuous === false);
  finish(app);
  check('전환하면 이번 라운드부터 퀴즈', /quiz-card/.test(app.html()));

  // 소리가 나는 환경에서 자동 학습을 끝까지 돌린다.
  const pronunciation = { get: async () => ({ base64: '', duration: 1 }), preload: async () => {} };
  const auto = continuous => {
    const item = load({ pronunciation, store: { course: '700', settings: { continuous, autoplay: false } } });
    item.click({ action: 'stage-auto', index: '0' });
    return item;
  };
  const until = async (item, pattern) => { for (let i = 0; i < 400 && !pattern.test(item.html()); i++) await item.runTimers(1); return pattern.test(item.html()); };
  app = auto(false);
  check('스테이지 자동 학습도 10단어 뒤 퀴즈', await until(app, /quiz-card/) && /ROUND 01/.test(at(app)), at(app));
  solve(app, r1);
  check('퀴즈 뒤 다음 라운드는 자동으로 이어 듣기', new RegExp(`data-action="learn" data-auto="1" data-round="${r2.id}"`).test(app.html()));
  app = auto(true);
  check('단어만이면 자동으로 다음 라운드', await until(app, /ROUND 02/) && /스테이지 자동 11\/100/.test(at(app)), at(app));

  app = load({ store: { course: '700', settings: { continuous: true, autoplay: false } } });
  app.click({ action: 'learn', round: s1.rounds[9].id });
  finish(app);
  check('단어만은 다음 스테이지로 이어짐', at(app) === 'STAGE 02 · ROUND 01', at(app));

  // 스테이지·라운드별 진행 표시
  const seen = Object.fromEntries([...r1.words, ...r2.words.slice(0, 4)].map(word => [word.id, day]));
  app = load({ store: { course: '700', seen, rounds: { [r1.id]: 9 } } });
  app.click({ nav: 'stages' });
  const card = /data-action="stage" data-index="0"[\s\S]*?<\/button>/.exec(app.html())[0].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  check('스테이지 카드에 단어와 퀴즈 진행', /단어 14\/100 퀴즈 1\/10/.test(card), card);
  app.click({ action: 'stage', index: '0' });
  const text = app.html().replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  check('라운드마다 단어와 퀴즈 상태', /단어 10\/10 퀴즈 통과 ✓ 9\/10/.test(text) && /단어 4\/10 퀴즈 미통과 학습 전/.test(text), text.slice(0, 600));
  check('스테이지 화면에도 토글', /mode-toggle/.test(app.html()));
})();
