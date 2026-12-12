// 코스 데이터를 읽어 발음 묶음(bank) 하나의 단어 목록을 JSON으로 내보낸다.
// 사용법: node tools/voice/export_words.js <bank>
// 출력: [{ audioId, en, example, ko }] — 이 묶음에서 처음 등장하는(소리 파일이 필요한) 단어만.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..', '..');
const files = ['words.js', 'examples.js', 'translations.js', 'visuals.js', 'stages.js',
  'advanced-content.js', 'course-800.js', 'advanced-900-content.js', 'course-900.js',
  'advanced-990-content.js', 'course-990.js'];
const ctx = { window: {} };
vm.createContext(ctx);
for (const file of files) {
  const full = path.join(root, file);
  if (fs.existsSync(full)) vm.runInContext(fs.readFileSync(full, 'utf8'), ctx, { filename: file });
}

const bank = Number(process.argv[2]);
const courses = [ctx.window.RALLY_STAGES, ctx.window.RALLY_800_STAGES, ctx.window.RALLY_900_STAGES, ctx.window.RALLY_990_STAGES]
  .filter(Boolean);
const seen = new Set();
const out = [];
for (const stages of courses) {
  for (const stage of stages) {
    for (const round of stage.rounds) {
      for (const word of round.words) {
        const audioId = word.audioId || word.id;
        if (Number(audioId.split('-')[0]) !== bank || seen.has(audioId)) continue;
        seen.add(audioId);
        out.push({ audioId, en: word.en, example: (word.example || '').replace(/[\[\]]/g, ''), ko: word.ko });
      }
    }
  }
}
process.stdout.write(JSON.stringify(out));
