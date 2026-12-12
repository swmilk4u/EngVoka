// 품사 정보가 없는 단어에 한글 뜻 모양으로 품사(명·동·형·부)를 붙여 pos.js를 만든다.
// 사용법: node tools/pos/build_pos.js            → pos.js 다시 쓰기
//         node tools/pos/build_pos.js --review   → 검토용 목록 출력
// 손으로 고친 값은 overrides에 두면 다시 만들어도 유지된다.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..', '..');
const ctx = { window: {} };
vm.createContext(ctx);
for (const file of ['words.js', 'examples.js', 'translations.js', 'visuals.js', 'stages.js', 'advanced-content.js', 'course-800.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), ctx);
}
const overrides = JSON.parse(fs.readFileSync(path.join(__dirname, 'overrides.json'), 'utf8'));

const adverbs = new Set(['즉시', '대략', '미리', '거의', '아직', '이미', '곧', '함께', '따로', '매우', '특히', '주로', '최근', '우선', '당분간', '각각 순서대로']);
const nounsEndingLikeAdjective = /(합의|동의|문의|회의|협의|논의|기한|권한|제한|시한)$/;
function guess(en, ko) {
  const first = ko.split(',')[0].trim();
  if (/다$/.test(first)) return '동';
  if (adverbs.has(first) || /(하게|히)$/.test(first) && / /.test(en) === false) return '부';
  if (/ly$/.test(en) && !/(supply|apply|reply|rely|family|assembly|monopoly|ally|anomaly|weekly|monthly|quarterly|daily|yearly|early)$/.test(en)) return '부';
  if (nounsEndingLikeAdjective.test(first)) return '명';
  if (/(적인|중인|의|운|한|된|는|은|던|쁜|른|진|난|찬|좋은|있는|없는)$/.test(first)) return '형';
  return '명';
}

const words = [...ctx.window.RALLY_STAGES, ...ctx.window.RALLY_800_STAGES].flatMap(s => s.rounds.flatMap(r => r.words));
const map = {};
for (const word of words) {
  if (word.pos || map[word.en]) continue;
  map[word.en] = overrides[word.en] || guess(word.en, word.ko);
}
if (process.argv.includes('--review')) {
  for (const tag of ['동', '형', '부', '명']) {
    const list = Object.entries(map).filter(([, p]) => p === tag).map(([en]) => `${en}=${words.find(w => w.en === en).ko}`);
    console.log(`\n## ${tag} (${list.length})\n${list.join(' | ')}`);
  }
} else {
  const body = `// tools/pos/build_pos.js로 만든 파일: 품사 정보가 없는 단어의 품사(명·동·형·부).\nwindow.RALLY_POS = ${JSON.stringify(map)};\n`;
  fs.writeFileSync(path.join(root, 'pos.js'), body);
  console.log(`pos.js: ${Object.keys(map).length}개`);
}
