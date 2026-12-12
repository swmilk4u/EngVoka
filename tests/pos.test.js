const { load, check } = require('./harness');
const app = load();
app.click({ action: 'learn', round: '1-1' });
check('카드 뜻 앞 품사 배지(데이터에 있는 품사)', /<p class="meaning"><span class="pos-badge pos-명" title="명사">명<\/span>의제, 안건/.test(app.html()), /<p class="meaning">.*?<\/p>/.exec(app.html())?.[0]);
const r2 = load();
r2.click({ action: 'learn', round: '2-1' });
check('pos.js로 붙인 품사 배지', /<p class="meaning"><span class="pos-badge pos-명" title="명사">명<\/span>업무, 과제/.test(r2.html()), /<p class="meaning">.*?<\/p>/.exec(r2.html())?.[0]);
const all = Object.values(r2.ctx.RALLY_POS);
check('pos.js 값은 정해진 6종', all.every(p => ['명', '동', '형', '부', '전', '접'].includes(p)), [...new Set(all)].join(','));
