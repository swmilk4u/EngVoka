const { load, check } = require('./harness');

(async () => {
  // 1) 기본값과 이전 설정 옮기기
  let app = load();
  app.click({ action: 'learn', round: '1-1', auto: '1' });
  check('자동 학습 상태 문구', /단어 → 뜻 → 예문/.test(app.html()), /id="auto-status"[^>]*>([^<]+)/.exec(app.html())?.[1]);
  check('카드에 뜻 듣기 버튼 없음', !/data-kind="meaning"/.test(app.html()));

  app = load({ store: { settings: { autoMode: 'both' } } });
  app.click({ action: 'learn', round: '1-1' });
  check('새 사용자 기본값은 full', load().ctx && (() => { const a = load(); a.click({ action: 'learn', round: '1-1' }); return a.data().settings.autoMode === 'full'; })());
  check('저장된 both는 full로 옮김', app.data().settings.autoMode === 'full', app.data().settings.autoMode);
  app = load({ store: { settings: { autoMode: 'both' }, meaningVoice: true } });
  app.click({ action: 'learn', round: '1-1' });
  check('옮긴 뒤 다시 고른 both는 유지', app.data().settings.autoMode === 'both', app.data().settings.autoMode);

  // 2) 재생 순서와 뜻 소리 누락 처리
  const calls = [];
  const pronunciation = {
    preload: async () => {},
    get: async (id, kind) => {
      calls.push(`${id}:${kind}`);
      if (kind === 'meaning' && id === '1-1-1') throw new Error('missing');
      return { base64: '', duration: 0.1 };
    },
  };
  app = load({ pronunciation });
  app.click({ action: 'learn', round: '1-1', auto: '1' });
  await app.runTimers(6);
  check('첫 카드 순서: 단어 → 뜻(없음) → 예문', calls.slice(0, 3).join(',') === '1-1-1:word,1-1-1:meaning,1-1-1:example', calls.slice(0, 3).join(','));
  check('뜻 소리가 없어도 일시 정지되지 않음', !/일시 정지/.test(/id="auto-status"[^>]*>([^<]+)/.exec(app.html())?.[1] || ''), /id="auto-status"[^>]*>([^<]+)/.exec(app.html())?.[1]);

  // 3) 800 복습 단어는 원래 700 단어 id로 뜻 소리를 찾음
  calls.length = 0;
  app = load({ pronunciation, store: { course: '800' } });
  const review = app.ctx.RALLY_800_STAGES[0].rounds[3];
  app.click({ action: 'learn', round: review.id, auto: '1' });
  await app.runTimers(6);
  const meaningCall = calls.find(c => c.endsWith(':meaning'));
  check('800 복습 단어 뜻 소리는 원래 id', meaningCall === `${review.words[0].audioId}:meaning`, `${meaningCall} vs ${review.words[0].audioId}`);
})();

// 스페이스 키: 자동 학습 중이면 일시 정지·계속 듣기
(async () => {
  const { load, check } = require('./harness');
  const app = load({ pronunciation: { preload: async () => {}, get: async () => ({ base64: '', duration: 0.1 }) } });
  app.click({ action: 'learn', round: '1-1', auto: '1' });
  const key = () => app.handlers.keydown({ code: 'Space', key: ' ', target: { closest: () => null }, preventDefault() {} });
  check('진행 표시 숨김', /id="auto-status" class="visually-hidden"/.test(app.html()));
  key(); check('스페이스로 일시 정지', /계속 듣기/.test(app.html()));
  key(); check('스페이스로 계속 듣기', /data-action="auto">일시 정지/.test(app.html()));
})();
