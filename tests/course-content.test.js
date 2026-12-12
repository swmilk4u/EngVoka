// 900·990 코스 데이터 형식과 중복 검사.
const { load, check } = require('./harness');
const app = load();
const w = app.ctx;
const norm = s => s.toLowerCase().replace(/[^a-z ]/g, '').trim();
const words700 = w.RALLY_STAGES.flatMap(s => s.rounds.flatMap(r => r.words));
const new800 = w.RALLY_800_STAGES.flatMap(s => s.rounds.filter(r => r.isNew).flatMap(r => r.words));
const seen = new Set([...words700, ...new800].map(x => norm(x.en)));
for (const [score, first] of [['900', 21], ['990', 31]]) {
  const stages = w[`RALLY_${score}_STAGES`];
  if (!stages) { console.log(`SKIP ${score} 코스 데이터 없음`); continue; }
  const rounds = stages.flatMap(s => s.rounds);
  const all = rounds.flatMap(r => r.words);
  const fresh = rounds.filter(r => r.isNew).flatMap(r => r.words);
  check(`${score}: 10스테이지 × 10라운드 × 10단어`, stages.length === 10 && stages.every(s => s.rounds.length === 10 && s.rounds.every(r => r.words.length === 10)), stages.map(s => s.rounds.map(r => r.words.length).join('')).join(' '));
  check(`${score}: 새 표현 300개`, fresh.length === 300, fresh.length);
  check(`${score}: 묶음 번호 ${first}~${first + 9}`, stages.every((s, i) => s.audioBank === first + i));
  check(`${score}: 단어 id 중복 없음`, new Set(all.map(x => x.id)).size === all.length);
  const bad = fresh.filter(x => !x.ko || !x.translation || !x.visual || !['명', '동', '형', '부', '전', '접'].includes(x.pos) || (x.example.match(/\[[^\]]+\]/g) || []).length !== 1);
  check(`${score}: 새 표현 형식(뜻·번역·그림·품사·[표시] 1개)`, bad.length === 0, bad.map(x => x.en).join(', '));
  const dup = fresh.filter(x => seen.has(norm(x.en)) || !seen.add(norm(x.en)));
  check(`${score}: 이전 코스·같은 코스와 겹치는 새 표현 없음`, dup.length === 0, dup.map(x => x.en).join(', '));
  const reviewIds = all.filter(x => !x.audioId.startsWith(`${x.id.split('-')[0]}-`)).map(x => x.audioId);
  check(`${score}: 복습 단어는 원래 소리 id`, reviewIds.every(id => Number(id.split('-')[0]) < first), reviewIds.slice(0, 3).join(','));
}
