const { load, check } = require('./harness');
const day = '2026-12-12';
const stages = load().ctx.RALLY_STAGES;
const seenRounds = list => Object.fromEntries(list.flatMap(round => round.words.map(word => [word.id, day])));
const [r1, r2, r3, r4] = stages[0].rounds;
const last = stages[7].rounds[7];
const start = () => {
  const app = load({ store: { course: '700', seen: seenRounds([r1, r2, r3]), rounds: { [r1.id]: 9, [r2.id]: 5 }, lastByCourse: { 700: last.id }, positions: { [r3.id]: 2 } } });
  app.click({ nav: 'quizzes' });
  return app;
};
const state = (app, round) => new RegExp(`quiz-chip (\\w+)"[^>]*data-round="${round.id}"`).exec(app.html())?.[1];

let app = start();
check('라운드 상태 4가지', [r1, r2, r3, r4].map(r => state(app, r)).join() === 'clear,retry,ready,later', [r1, r2, r3, r4].map(r => state(app, r)).join());
check('퀴즈 칸 100개', app.html().match(/class="quiz-chip /g).length === 100);
check('집계', /통과 1<\/span><span class="unpassed">미통과 99</.test(app.html()));
check('다음 퀴즈는 통과 못 한 첫 라운드', /다음 퀴즈: S1 R2/.test(app.html()));

app.click({ action: 'play', quiz: '1', round: r2.id });
check('바로 퀴즈 시작', /quiz-card/.test(app.html()) && /퀴즈 목록/.test(app.html()));
check('이어서 학습 위치는 그대로', app.data().lastByCourse ? app.data().lastByCourse['700'] === last.id : false);
for (let i = 0; i < 10; i++) {
  const prompt = r2.words.find(word => app.html().includes(`data-word="${word.id}"`));
  app.click({ action: 'answer', word: prompt.id });
  app.click({ action: 'quiz-next' });
}
check('결과 뒤 다음 퀴즈로 이어짐', new RegExp(`data-action="play" data-quiz="1" data-round="${r3.id}"[^>]*>다음 퀴즈: S1 R3`).test(app.html()), app.html().slice(0, 900));
check('카드 위치 기록 유지', app.data().positions[r3.id] === 2);
app.click({ action: 'exit-practice' });
check('나가면 퀴즈 목록', /quiz-summary/.test(app.html()));

app = load();
app.click({ nav: 'quizzes' });
check('학습 전이면 단어 먼저 안내', /단어 먼저 학습하기/.test(app.html()));
app = load({ store: { course: '700', rounds: Object.fromEntries(stages.flatMap(s => s.rounds.map(r => [r.id, 10]))) } });
app.click({ nav: 'quizzes' });
check('모두 통과', /모든 퀴즈를 통과했어요/.test(app.html()));

app = load({ store: { course: '700', seen: seenRounds([r1]) } });
app.click({ action: 'play', round: r1.id });
check('기존 바로 퀴즈는 라운드 선택으로 돌아감', /라운드 선택/.test(app.html()));
