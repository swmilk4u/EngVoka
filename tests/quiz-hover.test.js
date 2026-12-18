// 다음 문제로 넘어갔을 때 마우스가 그 자리에 있다는 이유만으로 보기가 선택된 것처럼 보이면 안 된다.
const { load, check } = require('./harness');

const app = load();
const round = app.ctx.RALLY_STAGES[0].rounds[0];
const choices = () => /<div class="choices([^"]*)"/.exec(app.html())?.[1];
const answer = () => app.click({ action: 'answer', word: round.words.find(word => app.html().includes(`data-word="${word.id}"`)).id });

app.click({ action: 'play', round: round.id });
check('새 문제는 마우스를 움직이기 전까지 강조 없음', choices() === ' rest', choices());
app.handlers.pointermove({});
answer();
check('마우스를 움직인 뒤 다시 그려지면 강조', choices() === '', choices());
app.click({ action: 'quiz-next' });
check('다음 문제로 넘어가면 다시 강조 없음', choices() === ' rest', choices());
answer();
check('움직이지 않고 답하면 계속 강조 없음', choices() === ' rest', choices());
