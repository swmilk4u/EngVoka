// 휴대폰 화면을 꺼도(document.hidden) 자동 학습 소리가 이어져야 한다.
const { load, check } = require('./harness');
const pronunciation = { get: async () => ({ base64: '', duration: 1 }), preload: async () => {} };
const start = continuous => {
  const app = load({ pronunciation, store: { course: '700', settings: { continuous, autoplay: false } } });
  const media = { handlers: {}, setActionHandler(type, fn) { this.handlers[type] = fn; } };
  app.ctx.navigator = { mediaSession: media };
  app.ctx.MediaMetadata = function (info) { Object.assign(this, info); };
  app.click({ action: 'stage-auto', index: '0' });
  return { app, media };
};
const hide = (app, hidden) => { app.ctx.document.hidden = hidden; app.handlers.visibilitychange(); };
// 화면이 꺼지면 타이머가 멈출 수 있으므로, 타이머 없이 소리의 ended만으로 진행시킨다.
const listen = async (app, pattern) => { for (let i = 0; i < 400 && !pattern.test(app.html()); i++) await app.flush(); return pattern.test(app.html()); };

(async () => {
  let { app, media } = start(true);
  hide(app, true);
  check('화면이 꺼져도 타이머 없이 다음 라운드까지', await listen(app, /<small>ROUND 02/), app.html().slice(0, 300));
  check('잠금화면에 단어와 뜻', Boolean(media.metadata?.title && media.metadata?.artist) && media.playbackState === 'playing', JSON.stringify(media));
  media.handlers.pause();
  const paused = app.html();
  for (let i = 0; i < 20; i++) await app.flush();
  check('잠금화면에서 일시 정지', app.html() === paused && media.playbackState === 'paused', media.playbackState);
  media.handlers.play();
  check('잠금화면에서 다시 재생', media.playbackState === 'playing' && await listen(app, /<small>ROUND 03/));

  ({ app, media } = start(false));
  hide(app, true);
  check('10단어 + 퀴즈면 퀴즈에서 기다림', await listen(app, /quiz-card/));
  check('소리 조작 해제', media.playbackState === 'none', media.playbackState);
  await app.runTimers(30);
  check('꺼진 동안 시간 초과로 틀리지 않음', /타이머 재개/.test(app.html()) && !/시간 초과/.test(app.html()) && !Object.keys(app.data().wrong || {}).length);
})();
