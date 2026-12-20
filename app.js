(() => {
  'use strict';

  const courses = Object.fromEntries([
    ['700', window.RALLY_STAGES],
    ['800', window.RALLY_800_STAGES],
    ['900', window.RALLY_900_STAGES],
    ['990', window.RALLY_990_STAGES],
  ].filter(([, stages]) => stages).map(([score, stages]) => {
    const rounds = stages.flatMap(stage => stage.rounds);
    return [score, { stages, rounds, words: rounds.flatMap(round => round.words) }];
  }));
  const courseOrder = Object.keys(courses);
  const validCourse = score => (courses[score] ? String(score) : '700');
  const byWord = new Map(Object.values(courses).flatMap(course => course.words.map(word => [word.id, word])));
  const byRound = new Map(Object.values(courses).flatMap(course => course.rounds.map(round => [round.id, round])));
  const labels = {
    home: '학습 홈', stages: '스테이지', quizzes: '퀴즈', stage: '스테이지', library: '단어장',
    mistakes: '오답 노트', study: '빠른 학습', quiz: '퀴즈', result: '라운드 결과', studio: '영상 스튜디오',
  };
  const storageKey = 'word-rally-v1';
  const defaultSettings = { autoplay: true, effects: true, rate: 1, autoMode: 'full', repeat: 1, gap: 1, continuous: false, quizLimit: 15 };
  const main = document.querySelector('#main');
  const dialog = document.querySelector('#settings');
  const notice = document.querySelector('#notice');
  const speaker = new Audio();
  const translationDelay = window.RALLY_TRANSLATION_DELAY_MS;
  const translationReadTime = 1400;
  const quizFeedbackTime = 3000;
  const dayStamp = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' });
  const pad = value => String(value).padStart(2, '0');
  const getDate = () => dayStamp.format(new Date());
  const safe = value => String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[c]);

  let hasStorage = true;
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(storageKey)) || {};
  } catch {
    try { localStorage.getItem(storageKey); } catch { hasStorage = false; }
  }
  const data = {
    course: validCourse(saved.course),
    settings: { ...defaultSettings, ...saved.settings },
    meaningVoice: true,
    seen: saved.seen || {},
    rounds: saved.rounds || {},
    positions: saved.positions || {},
    wrong: saved.wrong || {},
    srs: saved.srs || {},
    updatedAt: Number(saved.updatedAt) || 0,
    syncUser: saved.syncUser || null,
    lastByCourse: { '700': saved.lastRound, ...saved.lastByCourse },
    pointsByCourse: { '700': Number(saved.points) || 0, '800': 0, '900': 0, '990': 0, ...saved.pointsByCourse },
  };
  let { stages, rounds, words } = courses[data.course];
  // 한글 뜻 읽기가 생기기 전의 '단어 + 예문' 설정은 한 번 새 기본값으로 옮긴다.
  if (!saved.meaningVoice && data.settings.autoMode === 'both') data.settings.autoMode = 'full';

  // 간격 반복: 단어마다 다음 복습 날짜(due)와 단계(step)를 기록한다.
  const reviewIntervals = [1, 3, 7, 14, 30];
  const addDays = (date, days) => {
    const next = new Date(`${date}T00:00:00Z`);
    next.setUTCDate(next.getUTCDate() + days);
    return next.toISOString().slice(0, 10);
  };
  function backfillReviews() {
    for (const [id, date] of Object.entries(data.seen)) {
      if (!data.srs[id] && byWord.has(id)) data.srs[id] = { step: 0, due: addDays(date, 1) };
    }
  }
  backfillReviews();

  let page = 'home';
  let stageIndex = 0;
  let quizFocus = null; // 진행 띠에서 골라 들어온 퀴즈 스테이지
  // 마우스를 실제로 움직인 문제. 화면이 바뀌어도 커서가 그 자리에 있으면 새 보기가 선택된 것처럼 보이므로, 움직이기 전까지는 강조하지 않는다.
  let hoverQuestion = null;
  let run = null;
  let timer;
  let translationTimer;
  let quizTimer;
  let toastTimer;
  let audioContext;
  let audioSequence = 0;
  let activeAudio;
  const library = { search: '', stage: 'all', page: 0 };
  const studio = { stage: 0, round: 0, index: 0, format: 'wide', playing: false, ticket: 0, revealAt: 0 };

  let account = null;
  const sync = window.RALLY_SYNC || { enabled: false };

  function writeLocal() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(data));
    } catch {
      if (hasStorage) toast('브라우저 저장 공간을 사용할 수 없어 이번 학습만 기록됩니다.');
      hasStorage = false;
    }
  }

  function save() {
    data.updatedAt = Date.now();
    writeLocal();
    if (account && data.syncUser === account.id) sync.push(snapshot());
  }

  const progressKeys = ['seen', 'rounds', 'positions', 'wrong', 'srs', 'lastByCourse', 'pointsByCourse'];
  const snapshot = () => JSON.parse(JSON.stringify({ ...data, syncUser: undefined }));

  // 게스트로 쌓은 기록과 계정 기록을 합친다: 더 많이 진행한 쪽을 남긴다.
  function mergeProgress(local, remote) {
    const pick = (a = {}, b = {}, better) => {
      const out = { ...a };
      for (const [key, value] of Object.entries(b)) out[key] = key in out ? better(out[key], value) : value;
      return out;
    };
    const later = (a, b) => (a > b ? a : b);
    return {
      ...remote,
      seen: pick(local.seen, remote.seen, later),
      rounds: pick(local.rounds, remote.rounds, Math.max),
      positions: pick(local.positions, remote.positions, Math.max),
      wrong: pick(local.wrong, remote.wrong, (a, b) => ((a.time || 0) >= (b.time || 0) ? a : b)),
      srs: pick(local.srs, remote.srs, (a, b) => (a.step !== b.step ? (a.step > b.step ? a : b) : a.due >= b.due ? a : b)),
      pointsByCourse: pick(local.pointsByCourse, remote.pointsByCourse, Math.max),
      lastByCourse: { ...remote.lastByCourse, ...local.lastByCourse },
      settings: { ...remote.settings, ...local.settings },
      course: local.course || remote.course,
      updatedAt: Date.now(),
    };
  }

  function applyProgress(source) {
    for (const key of progressKeys) data[key] = { ...(source[key] || {}) };
    data.settings = { ...defaultSettings, ...source.settings };
    if (!source.meaningVoice && data.settings.autoMode === 'both') data.settings.autoMode = 'full';
    data.course = validCourse(source.course);
    data.updatedAt = Number(source.updatedAt) || Date.now();
    ({ stages, rounds, words } = courses[data.course]);
    backfillReviews();
    if (['study', 'quiz', 'result'].includes(page)) header();
    else {
      if (page === 'stage' && !stages[stageIndex]) stageIndex = 0;
      render();
    }
  }

  let syncing = false;
  async function syncDown() {
    if (!account || syncing) return;
    syncing = true;
    const uid = account.id;
    try {
      const remote = await sync.pull();
      if (account?.id !== uid) return;
      if (!remote) {
        data.syncUser = uid;
        save();
        await sync.flush();
        toast('이 기기의 학습 기록을 계정에 저장했어요.');
      } else if (data.syncUser === uid) {
        if ((remote.updatedAt || 0) > data.updatedAt) applyProgress(remote);
        else if (data.updatedAt > (remote.updatedAt || 0)) { sync.push(snapshot()); await sync.flush(); }
        writeLocal();
      } else if (!data.syncUser) {
        applyProgress(mergeProgress(snapshot(), remote));
        data.syncUser = uid;
        save();
        await sync.flush();
        toast('이 기기의 기록을 계정 기록과 합쳤어요.');
      } else {
        applyProgress(remote);
        data.syncUser = uid;
        writeLocal();
        toast('계정의 학습 기록을 불러왔어요.');
      }
    } catch (error) {
      console.warn('sync failed', error);
      toast('학습 기록을 동기화하지 못했어요. 이 기기에는 저장돼요.');
    } finally {
      syncing = false;
    }
  }

  function accountView() {
    const box = document.querySelector('#account-button');
    const panel = document.querySelector('#account-panel');
    if (!box || !panel) return;
    box.hidden = !sync.enabled;
    panel.hidden = !sync.enabled;
    if (!sync.enabled) return;
    const name = account?.user_metadata?.full_name || account?.email || '';
    box.textContent = account ? (name.trim()[0] || '●').toUpperCase() : '로그인';
    box.classList.toggle('signed-in', Boolean(account));
    box.setAttribute('aria-label', account ? `${name} 계정 · 동기화 설정` : 'Google로 로그인');
    box.title = account ? `${name} · 기록 동기화 중` : 'Google로 로그인하면 기기 사이에 기록이 이어져요';
    panel.innerHTML = account
      ? `<span><strong>${safe(name)}</strong><small>Google 계정 · 기록을 기기 사이에 동기화해요</small></span><button class="button secondary compact" data-action="sign-out" type="button">로그아웃</button>`
      : `<span><strong>계정 연결</strong><small>로그인하면 PC와 핸드폰에서 같은 기록을 이어서 볼 수 있어요</small></span><button class="button compact" data-action="sign-in" type="button">Google로 로그인</button>`;
  }

  function toast(message) {
    clearTimeout(toastTimer);
    notice.textContent = message;
    notice.hidden = false;
    toastTimer = setTimeout(() => { notice.hidden = true; }, 3300);
  }

  function stopAudio() {
    audioSequence += 1;
    activeAudio?.finish(false);
    speaker.pause();
    speaker.removeAttribute('src');
  }

  // 소리 없는 WAV(8kHz, 8bit). 화면이 꺼진 휴대폰은 소리가 끊기면 페이지를 재우므로 쉬는 시간도 재생으로 채운다.
  const silences = new Map();
  function silence(ms) {
    if (!silences.has(ms)) {
      const size = Math.round(ms * 8);
      const int = (value, bytes) => Array.from({ length: bytes }, (_, i) => String.fromCharCode(value >>> (i * 8) & 255)).join('');
      silences.set(ms, `data:audio/wav;base64,${btoa(`RIFF${int(36 + size, 4)}WAVEfmt ${int(16, 4)}${int(1, 2)}${int(1, 2)}${int(8000, 4)}${int(8000, 4)}${int(1, 2)}${int(8, 2)}data${int(size, 4)}${'\x80'.repeat(size)}`)}`);
    }
    return silences.get(ms);
  }

  // ms만큼 쉬고 next를 부른다. 타이머와 무음 재생 중 먼저 끝나는 쪽을 따른다.
  function rest(ms, next) {
    stopAudio();
    clearTimeout(timer);
    const events = new AbortController();
    const cancel = () => { events.abort(); activeAudio = null; };
    const done = () => {
      if (events.signal.aborted) return;
      cancel();
      clearTimeout(timer);
      next();
    };
    activeAudio = { finish: cancel };
    timer = setTimeout(done, ms);
    speaker.addEventListener('ended', done, { signal: events.signal });
    // 100ms 단위로 올림해 같은 길이의 무음을 다시 쓴다.
    speaker.src = silence(Math.max(100, Math.ceil(ms / 100) * 100));
    speaker.playbackRate = 1;
    speaker.play().catch(() => {});
  }

  // 잠금화면과 이어폰 버튼: 자동 학습 중인 단어를 보여주고 재생을 조작한다.
  function updateMedia() {
    const media = window.navigator?.mediaSession;
    if (!media) return;
    const status = page === 'study' ? run.auto.status : 'off';
    const on = status !== 'off';
    media.playbackState = on ? status : 'none';
    const word = on ? run.words[run.index] : null;
    media.metadata = word && window.MediaMetadata ? new window.MediaMetadata({ title: word.en, artist: word.ko, album: 'Word Rally' }) : null;
    const controls = {
      play: () => { if (run.auto.status === 'paused') actions.auto(); },
      pause: () => { if (run.auto.status === 'playing') actions.auto(); },
      previoustrack: () => actions.prev(),
      nexttrack: () => advanceCard(),
    };
    for (const [type, control] of Object.entries(controls)) {
      media.setActionHandler(type, on ? () => { if (page === 'study') control(); } : null);
    }
  }

  async function pronounce(word, { kind = 'word', rate = data.settings.rate, report = true, offset = 0, owner } = {}) {
    stopAudio();
    const sequence = audioSequence;
    let clip;
    try {
      clip = await window.RALLY_PRONUNCIATION.get(word.audioId || word.id, kind);
    } catch (error) {
      if (report && sequence === audioSequence) toast(error.message);
      return false;
    }
    if (sequence !== audioSequence) return false;
    return new Promise(resolve => {
      const events = new AbortController();
      const start = Math.min(offset, Math.max(0, clip.duration - .08));
      const finish = played => {
        events.abort();
        clearTimeout(limit);
        activeAudio = null;
        if (!played) speaker.pause();
        if (!played && report && sequence === audioSequence) toast('음성을 재생할 수 없어요. 다시 눌러 주세요.');
        resolve(played);
      };
      const limit = setTimeout(() => finish(false), (clip.duration - start) * 1000 / rate + 5000);
      activeAudio = { owner, finish };
      speaker.addEventListener('ended', () => finish(true), { signal: events.signal });
      speaker.addEventListener('error', () => finish(false), { signal: events.signal });
      speaker.src = `data:audio/mpeg;base64,${clip.base64}`;
      speaker.playbackRate = rate;
      speaker.preservesPitch = true;
      if (start) {
        speaker.addEventListener('loadedmetadata', () => { speaker.currentTime = start; }, {
          once: true, signal: events.signal,
        });
      }
      speaker.play().catch(() => {
        if (!events.signal.aborted) finish(false);
      });
    });
  }

  function sound(outcome) {
    if (!data.settings.effects) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    try {
      audioContext ||= new AudioContext();
      audioContext.resume().catch(() => {});
      const notes = { right: [523, 659], wrong: [311, 247], finish: [523, 659, 784, 1047] }[outcome];
      for (const [index, note] of notes.entries()) {
        const start = audioContext.currentTime + index * .087;
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.value = note;
        gain.gain.setValueAtTime(.0001, start);
        gain.gain.exponentialRampToValueAtTime(outcome === 'wrong' ? .08 : .13, start + .018);
        gain.gain.exponentialRampToValueAtTime(.0001, start + .18);
        oscillator.connect(gain).connect(audioContext.destination);
        oscillator.start(start);
        oscillator.stop(start + .2);
      }
    } catch {
      // 발음과 게임은 효과음 장치 상태에 관계없이 계속 진행됩니다.
    }
  }

  function markSeen(word) {
    data.seen[word.id] = getDate();
    data.srs[word.id] ||= { step: 0, due: addDays(getDate(), 1) };
  }

  function scheduleReview(word, correct) {
    const today = getDate();
    const entry = data.srs[word.id] || { step: 0, due: today };
    if (!correct) data.srs[word.id] = { step: 0, due: addDays(today, 1) };
    else if (entry.due <= today) {
      const step = Math.min(entry.step + 1, reviewIntervals.length - 1);
      data.srs[word.id] = { step, due: addDays(today, reviewIntervals[step]) };
    } else data.srs[word.id] = entry;
  }

  function dueWords(date = getDate()) {
    return words.filter(word => data.srs[word.id] && data.srs[word.id].due <= date)
      .sort((a, b) => data.srs[a.id].due.localeCompare(data.srs[b.id].due) || data.srs[a.id].step - data.srs[b.id].step);
  }

  function addWrong(word, counted) {
    const previous = data.wrong[word.id];
    data.wrong[word.id] = { count: (previous?.count || 0) + Number(counted), time: Date.now(), streak: 0 };
  }

  // 오답 노트의 단어는 퀴즈에서 연속으로 clearStreak번 맞혀야 빠진다.
  const clearStreak = 2;

  function creditWrong(word) {
    const entry = data.wrong[word.id];
    if (!entry) return null;
    const streak = (entry.streak || 0) + 1;
    if (streak >= clearStreak) {
      delete data.wrong[word.id];
      return 'cleared';
    }
    entry.streak = streak;
    return 'progress';
  }

  function mistakes() {
    return Object.entries(data.wrong).filter(([id]) => byWord.get(id)?.course === data.course)
      .sort(([, a], [, b]) => b.count - a.count || b.time - a.time).map(([id]) => byWord.get(id));
  }

  const cleared = round => (data.rounds[round.id] || 0) >= 8;
  const roundSeen = round => round.words.filter(word => data.seen[word.id]).length;
  const stageSeen = stage => stage.rounds.reduce((sum, round) => sum + roundSeen(round), 0);
  const stageClears = stage => stage.rounds.filter(cleared).length;
  // 퀴즈를 끝까지 풀었지만 아직 통과하지 못한 라운드. 막대에서 통과(진한 색) 뒤에 연한 색으로 잇는다.
  const tried = round => data.rounds[round.id] !== undefined && !cleared(round);
  const stageTries = stage => stage.rounds.filter(tried).length;
  const triedBar = percent => percent ? `<b class="tried" style="width:${percent}%"></b>` : '';
  // 화면에는 통과 / 미통과로만 보여준다. 미통과는 안에서 재도전(retry) / 단어를 다 봄(ready) / 학습 전(later)으로 나눈다.
  const quizState = round => cleared(round) ? 'clear' : data.rounds[round.id] !== undefined ? 'retry'
    : round.words.every(word => data.seen[word.id]) ? 'ready' : 'later';
  // after 다음 순서부터 찾아, 아직 통과하지 못한 퀴즈 중 풀 수 있는 것을 고른다.
  function nextQuiz(after) {
    const first = rounds.indexOf(after) + 1;
    return [...rounds.slice(first), ...rounds.slice(0, first)].find(round => round !== after && ['ready', 'retry'].includes(quizState(round)));
  }
  const courseProgress = score => {
    const cleared100 = courses[score].rounds.filter(cleared).length;
    return { cleared: cleared100, total: courses[score].rounds.length, achieved: cleared100 === courses[score].rounds.length };
  };
  // 홈의 한 줄 로드맵: 지금 위치는 위쪽 진행 띠가 보여주므로 코스별 통과율만 둔다.
  function roadmap() {
    const items = courseOrder.map(score => {
      const { cleared: done, total, achieved } = courseProgress(score);
      const percent = Math.round(done / total * 100);
      const state = achieved ? '달성' : `${percent}%`;
      return `<button class="roadmap-item${score === data.course ? ' current' : ''}${achieved ? ' achieved' : ''}" data-course="${score}" aria-label="TOEIC ${score} 코스 ${state}" title="퀴즈 통과 ${done}/${total}라운드">
        <span><strong>${score}</strong><small>${state}</small></span>
        <span class="roadmap-bar" aria-hidden="true"><span style="width:${percent}%"></span></span>
      </button>`;
    }).join('');
    const next = courseOrder[courseOrder.indexOf(data.course) + 1];
    const action = courseProgress(data.course).achieved && next
      ? `<button class="button compact" data-course="${next}">다음 레벨: ${next} 코스 <span aria-hidden="true">→</span></button>` : '';
    return `<section class="roadmap panel" aria-labelledby="roadmap-title"><h2 id="roadmap-title">로드맵</h2><div class="roadmap-items">${items}</div>${action}</section>`;
  }
  const reviewed = () => words.filter(word => data.seen[word.id]).length;

  // 코스마다 다시 나오는 복습 단어는 원래 단어(audioId)로 묶어 한 번만 센다.
  const originalId = word => word.audioId || word.id;
  const uniqueWords = new Set([...byWord.values()].map(originalId)).size;

  // 모든 화면 위에 고정되는 띠: 단어 상황과 퀴즈 상황을 스테이지별로 나란히 보여준다. 누르면 바로가기.
  function progressStrip() {
    const practicing = ['study', 'quiz', 'result'].includes(page) && run?.round;
    const quizzing = page === 'quizzes' || (['quiz', 'result'].includes(page) && Boolean(run?.round));
    const active = practicing ? run.round.stage : page === 'stage' ? stageIndex : quizFocus !== null ? quizFocus
      : ((page === 'quizzes' && nextQuiz()) || recommendedRound()).stage;
    const number = value => value.toLocaleString('ko');
    const rate = (value, total) => Math.floor(value / total * 1000) / 10;
    const counts = stages.map(stageSeen);
    const done = counts.reduce((sum, count) => sum + count, 0);
    const passed = rounds.filter(cleared).length;
    const overall = new Set(Object.keys(data.seen).filter(id => byWord.has(id)).map(id => originalId(byWord.get(id)))).size;
    const bars = (kind, label, action, current, fill, info, light = () => 0) => `<div class="strip-bars ${kind}" role="group" aria-label="${label} 바로가기">${stages.map((stage, index) => {
      const here = current && index === active;
      const text = `S${index + 1} ${safe(stage.title)} · ${info(stage, index)}`;
      return `<button class="strip-stage${here ? ' current' : ''}" data-action="${action}" data-index="${index}"${here ? ' aria-current="true"' : ''} aria-label="${label} ${text}" title="${text}"><i><b style="width:${fill(stage, index)}%"></b>${triedBar(light(stage))}</i></button>`;
    }).join('')}</div>`;
    const total = (value, all, unit) => `<strong class="strip-total">${number(value)} / ${number(all)}<span class="wide">${unit}</span> <em class="wide">${rate(value, all)}%</em></strong>`;
    return `<strong class="strip-title">단어<span class="wide"> 상황</span></strong>
      ${bars('words', '단어', 'stage', !quizzing, (stage, index) => counts[index], (stage, index) => `${counts[index]}/100단어 학습`)}
      ${total(done, words.length, '단어')}
      <strong class="strip-title">퀴즈<span class="wide"> 상황</span></strong>
      ${bars('quizzes', '퀴즈', 'quiz-stage', quizzing, stage => stageClears(stage) * 10, stage => `${stageClears(stage)}/10라운드 통과${stageTries(stage) ? `, ${stageTries(stage)}라운드는 풀었지만 미통과` : ''}`, stage => stageTries(stage) * 10)}
      ${total(passed, rounds.length, '라운드')}
      <div class="strip-labels" aria-hidden="true">${stages.map((stage, index) => `<span${index === active ? ' class="current"' : ''}>S${index + 1}</span>`).join('')}</div>
      <small class="strip-overall">전체<span class="wide"> 코스</span> ${number(overall)} / ${number(uniqueWords)}<span class="wide">단어</span></small>`;
  }

  function recommendedRound() {
    const last = byRound.get(data.lastByCourse[data.course]);
    const recent = last?.course === data.course ? last : rounds[0];
    if (!cleared(recent)) return recent;
    const first = rounds.indexOf(recent) + 1;
    return [...rounds.slice(first), ...rounds.slice(0, first)].find(round => !cleared(round)) || rounds[0];
  }

  function setPage(target, focus = true) {
    clearTimeout(timer);
    clearTimeout(quizTimer);
    stopAudio();
    if (target !== 'studio') studio.playing = false;
    if (target === 'studio' && page !== 'studio') studio.revealAt = performance.now() + translationDelay;
    page = target;
    quizFocus = null;
    render();
    if (focus) {
      window.scrollTo({ top: 0 });
      main.focus({ preventScroll: true });
    }
  }

  function header() {
    const active = ['quiz', 'result'].includes(page) && run?.quizMenu ? 'quizzes' : page === 'stage' || (['study', 'quiz', 'result'].includes(page) && !run?.review)
      ? 'stages' : ['study', 'quiz', 'result'].includes(page) ? run?.srs ? 'home' : 'mistakes' : page;
    document.querySelector('#page-label').textContent = labels[page];
    document.querySelector('#progress-strip').innerHTML = progressStrip();
    updateMedia();
    document.querySelector('#course-goal').textContent = `TOEIC ${data.course}`;
    for (const button of document.querySelectorAll('.course-switch [data-course]')) {
      button.setAttribute('aria-pressed', button.dataset.course === data.course);
      button.hidden = !courses[button.dataset.course];
    }
    for (const button of document.querySelectorAll('nav [data-nav]')) {
      if (button.dataset.nav === active) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    }
    const soundToggle = document.querySelector('#sound-toggle');
    soundToggle.setAttribute('aria-pressed', data.settings.effects);
    soundToggle.setAttribute('aria-label', data.settings.effects ? '효과음 끄기' : '효과음 켜기');
    const count = mistakes().length;
    document.querySelector('#nav-mistakes').hidden = !count;
    document.querySelector('#nav-mistakes').textContent = count;
    document.querySelector('#nav-quizzes').textContent = `통과 ${Math.floor(rounds.filter(cleared).length / rounds.length * 100)}%`;
    accountView();
  }

  const pageHead = (title, message) => `<header class="page-head"><h1>${title}</h1><p>${message}</p></header>`;
  const meter = (value, max, label) => `<progress class="meter" value="${value}" max="${max}" aria-label="${label}"></progress>`;
  const back = (route, label) => `<button class="link-button back" data-action="${route}"><span aria-hidden="true">←</span> ${label}</button>`;
  const posNames = { 명: '명사', 동: '동사', 형: '형용사', 부: '부사', 전: '전치사', 접: '접속사' };
  const posOf = word => (word.pos ? word.pos.slice(0, 1) : window.RALLY_POS?.[word.en]) || '';
  const posBadge = word => { const pos = posOf(word); return pos ? `<span class="pos-badge pos-${pos}" title="${posNames[pos] || pos}">${pos}</span>` : ''; };
  const meaningText = word => `${posBadge(word)}${safe(word.ko)}`;
  const audioButton = (word, label = '발음 듣기', classes = 'secondary compact', kind = 'word') =>
    `<button class="button ${classes}" data-action="audio" data-word="${word.id}" data-kind="${kind}"><span class="sound-icon" aria-hidden="true"></span>${label}</button>`;
  const delayedTranslation = (value, tag, className) => value
    ? `<${tag} class="${className}" lang="ko" data-translation aria-hidden="true">${safe(value)}</${tag}>` : '';
  const wordVisual = (word, size = '') => word.visual
    ? `<span class="word-visual ${size}" aria-hidden="true">${safe(word.visual)}</span>` : '';
  const highlightedExample = word => safe(word.example).replace(/\[([^\]]+)\]/g, '<strong>$1</strong>');

  function example(word) {
    if (!word.example) return '';
    return `<div class="card-example">
      <p class="example"><span lang="en">${highlightedExample(word)}</span>${delayedTranslation(word.translation, 'small', 'example-translation')}</p>
      ${audioButton(word, '예문 듣기', 'secondary compact', 'example')}
    </div>`;
  }

  // 스테이지별 단어·퀴즈 진행 막대 두 줄.
  function stageProgress(stage) {
    const row = (kind, label, value, max, light = 0) => `<span class="stage-progress-row ${kind}"><span>${label}</span><i><b style="width:${value / max * 100}%"></b>${triedBar(light / max * 100)}</i><span>${value}/${max}</span></span>`;
    return `<span class="stage-progress">${row('words', '단어', stageSeen(stage), 100)}${row('quizzes', '퀴즈', stageClears(stage), 10, stageTries(stage))}</span>`;
  }

  // 학습 모드: continuous가 켜져 있으면 '단어만', 꺼져 있으면 '10단어 + 퀴즈'.
  const modeToggle = () => `<div class="mode-toggle" role="group" aria-label="학습 모드">
    <button type="button" data-action="study-mode" data-mode="quiz" aria-pressed="${!data.settings.continuous}" title="10단어를 익힌 뒤 퀴즈를 풀어요">10단어 + 퀴즈</button>
    <button type="button" data-action="study-mode" data-mode="words" aria-pressed="${data.settings.continuous}" title="퀴즈 없이 다음 10단어로 넘어가요">단어만</button>
  </div>`;

  function stageCard(stage) {
    return `<button class="stage-card" data-action="stage" data-index="${stage.number - 1}">
      <span class="stage-icon ${stage.color}" aria-hidden="true">${stage.icon}</span>
      <span><small>STAGE ${pad(stage.number)}</small><strong>${stage.title}</strong><em>${stage.en}</em></span>
      <span class="stage-card-end">${stageProgress(stage)}<span aria-hidden="true">›</span></span>
    </button>`;
  }

  function srsCard() {
    const due = dueWords().length;
    if (due) {
      return `<div class="mini-review srs-card panel due"><div><strong>오늘의 복습 ${due}개</strong><small>잊기 전에 다시 꺼내 볼 단어예요 · 1·3·7·14·30일 간격</small></div><button class="button compact" data-action="srs">복습 시작 <span aria-hidden="true">→</span></button></div>`;
    }
    const tomorrow = dueWords(addDays(getDate(), 1)).length;
    return `<div class="mini-review srs-card panel"><div><strong>오늘의 복습 완료</strong><small>${tomorrow ? `내일 복습할 단어 ${tomorrow}개` : '새 단어를 학습하면 복습 일정이 생겨요'}</small></div><span class="srs-check" aria-hidden="true">✓</span></div>`;
  }

  function home() {
    const current = recommendedRound();
    const today = words.filter(word => data.seen[word.id] === getDate()).length;
    const count = mistakes().length;
    const done = reviewed();
    const clear = stages.filter(stage => stageClears(stage) === 10).length;
    const stagePreview = stages.slice(Math.min(current.stage, stages.length - 3), Math.min(current.stage, stages.length - 3) + 3);
    const intro = {
      800: '새로운 실전 표현 300개와 심화 복습 700개를 문맥 속에서 연습하세요.',
      900: '고득점 독해·바꿔 말하기 표현 300개와 심화 복습 700개로 900점대를 준비하세요.',
      990: '만점권 고급 어휘 300개와 심화 복습 700개로 마지막 한 문제까지 잡으세요.',
    }[data.course] || '단어를 듣고, 뜻을 익히고, 퀴즈로 기억을 확인하세요.';
    return pageHead('학습 홈', intro) + `
      <section class="hero" aria-labelledby="hero-title">
        <div class="hero-orbits" aria-hidden="true"></div>
        <div class="hero-copy">
          <span class="hero-label"><span aria-hidden="true">✦</span> STAGE ${pad(current.stage + 1)} · ROUND ${pad(current.index + 1)}</span>
          <h2 id="hero-title">오늘의 10단어</h2>
          <p>${current.label} 단어 10개를 발음과 함께 익혀보세요.</p>
          <div class="hero-actions">
            <button class="button lime" data-action="learn" data-round="${current.id}" data-resume="1"><span aria-hidden="true">▶</span> ${data.positions[current.id] ? '빠른 학습 이어하기' : '빠른 학습 시작'}</button>
            <button class="button hero-secondary" data-action="learn" data-round="${current.id}" data-resume="1" data-auto="1">자동 학습</button>
            <button class="link-button hero-link" data-action="play" data-round="${current.id}">바로 퀴즈 <span aria-hidden="true">→</span></button>
          </div>
          ${modeToggle()}
        </div>
        <img class="hero-art" src="assets/rally-mascot.webp" width="800" height="533" alt="">
      </section>
      ${roadmap()}
      <div class="dashboard-grid">
        <section aria-labelledby="home-stages">
          <div class="section-title"><h2 id="home-stages">스테이지</h2><button class="link-button" data-nav="stages">전체 10단계 <span aria-hidden="true">→</span></button></div>
          <div class="stage-cards">${stagePreview.map(stageCard).join('')}</div>
        </section>
        <section aria-labelledby="home-stats">
          <div class="section-title"><h2 id="home-stats">나의 학습</h2></div>
          <div class="stats">
            <div class="stats-main"><div><p>학습한 단어</p><strong>${done.toLocaleString('ko')} <span>/ 1,000개</span></strong></div><span class="stage-icon" aria-hidden="true">◎</span></div>
            ${meter(done, words.length, '전체 단어 학습 진행률')}
            <div class="stat-line"><span>오늘 본 단어</span><strong>${today}개</strong></div>
            <div class="stat-line"><span>완료 스테이지</span><strong>${clear} / 10</strong></div>
            <div class="stat-line"><span>누적 점수</span><strong>${data.pointsByCourse[data.course].toLocaleString('ko')} XP</strong></div>
          </div>
          ${srsCard()}
          <div class="mini-review panel"><div><strong>오답 노트</strong><small>복습할 단어 ${count}개</small></div><button data-nav="mistakes" class="button secondary compact">열기 <span aria-hidden="true">›</span></button></div>
        </section>
      </div>`;
  }

  // 스테이지 이어하기 위치: 아직 안 본 첫 단어. 모두 봤다면 마지막으로 멈춘 카드. 처음부터면 null.
  function stageResume(stage) {
    for (const round of stage.rounds) {
      const index = round.words.findIndex(word => !data.seen[word.id]);
      if (index >= 0) return round.index || index ? { round, index } : null;
    }
    const last = stage.rounds.find(round => round.id === data.lastByCourse[data.course]);
    const index = last && data.positions[last.id];
    return last && index !== undefined && (last.index || index) ? { round: last, index } : null;
  }

  function stageAuto(stage) {
    const resume = stageResume(stage);
    const button = (label, restart, classes = '') => `<button class="button ${classes}" data-action="stage-auto" data-index="${stage.number - 1}"${restart ? ' data-restart="1"' : ''}>${label}</button>`;
    const flow = data.settings.continuous ? '퀴즈 없이 이어서 들어요' : '10단어마다 퀴즈를 풀어요';
    return `<div class="stage-auto panel"><div><strong>스테이지 자동 학습</strong><small>${resume
      ? `ROUND ${pad(resume.round.index + 1)} · ${resume.index + 1}번째 단어부터`
      : 'ROUND 01부터 100단어'} · ${flow}</small></div>
      <div class="stage-auto-actions">${modeToggle()}${resume
        ? button('처음부터', true, 'secondary') + button('<span aria-hidden="true">▶</span> 이어서 듣기')
        : button('<span aria-hidden="true">▶</span> 자동 학습 시작')}</div></div>`;
  }

  function roundQuiz(round) {
    const state = quizState(round);
    const best = data.rounds[round.id];
    const [label, note] = { clear: ['퀴즈 통과', `✓ ${best}/10`], retry: ['퀴즈 미통과', `${best}/10`], ready: ['퀴즈 미통과', '풀기'], later: ['퀴즈 미통과', '학습 전'] }[state];
    return `<button class="quiz-chip ${state}" data-action="play" data-round="${round.id}" aria-label="${safe(round.label)} ${label} ${note}"><strong>${label}</strong><small>${note}</small></button>`;
  }

  function stageView() {
    const stage = stages[stageIndex];
    const count = stageClears(stage);
    return back('all-stages', '스테이지 전체') + `
      <div class="stage-intro panel"><span class="stage-icon ${stage.color}" aria-hidden="true">${stage.icon}</span><div>
        <h1>${pad(stage.number)}. ${stage.title}</h1><p>100단어 · 10라운드</p></div>${stageProgress(stage)}
      </div>
      ${count === 10 && nextStageRound(stageIndex) ? (() => { const target = nextStageRound(stageIndex); return `<div class="stage-next panel"><div><strong>이 스테이지를 모두 통과했어요</strong><small>다음은 ${pad(target.stage + 1)}. ${safe(stages[target.stage].title)} · ${safe(target.label)}</small></div><button class="button" data-action="learn" data-round="${target.id}">다음 스테이지 <span aria-hidden="true">→</span></button></div>`; })() : ''}
      ${stageAuto(stage)}
      <div class="section-title"><h2>라운드 선택</h2></div>
      <div class="round-list">${stage.rounds.map(round => `
        <div class="round-row panel ${cleared(round) ? 'clear' : ''}">
          <button class="round-main" data-action="learn" data-round="${round.id}" data-resume="1">
            <span class="round-index">${cleared(round) ? '✓' : pad(round.index + 1)}</span>
            <span><strong>${round.label}</strong><small>단어 ${roundSeen(round)}/10${round.course !== '700' ? round.isNew ? ' · 새 표현' : ' · 심화 복습' : ''}</small>
              <i class="round-bar" aria-hidden="true"><b style="width:${roundSeen(round) * 10}%"></b></i></span>
          </button>
          ${roundQuiz(round)}
        </div>`).join('')}</div>`;
  }

  function quizzesView() {
    const states = rounds.map(quizState);
    const tally = state => states.filter(item => item === state).length;
    const next = nextQuiz();
    const chip = round => {
      const state = quizState(round);
      const best = data.rounds[round.id];
      const status = { clear: `통과 ${best}/10`, retry: `미통과 ${best}/10`, ready: '미통과', later: '미통과, 단어 학습 전' }[state];
      return `<button class="quiz-chip ${state}" data-action="play" data-quiz="1" data-round="${round.id}" aria-label="라운드 ${round.index + 1} ${safe(round.label)} 퀴즈, ${status}" title="${safe(round.label)} · ${status}"><strong>R${round.index + 1}</strong><small>${{ clear: `✓ ${best}/10`, retry: `${best}/10`, ready: '풀기', later: '학습 전' }[state]}</small></button>`;
    };
    return pageHead('퀴즈', '단어를 다 본 라운드부터 퀴즈로 확인하세요. 10문제 중 8개를 맞히면 통과예요.') + `
      <section class="quiz-summary panel" aria-label="퀴즈 진행 상황">
        <div class="quiz-summary-head"><div><small>통과한 퀴즈</small><strong>${tally('clear')} <span>/ ${rounds.length}라운드</span></strong></div>
          ${next ? `<button class="button" data-action="play" data-quiz="1" data-round="${next.id}">다음 퀴즈: S${next.stage + 1} R${next.index + 1} <span aria-hidden="true">→</span></button>`
            : tally('clear') === rounds.length ? '<span>모든 퀴즈를 통과했어요</span>'
            : '<button class="button secondary" data-nav="home">단어 먼저 학습하기</button>'}</div>
        <div class="quiz-bar" role="progressbar" aria-label="퀴즈 통과 라운드" aria-valuemin="0" aria-valuemax="${rounds.length}" aria-valuenow="${tally('clear')}"><b style="width:${tally('clear') / rounds.length * 100}%"></b>${triedBar(tally('retry') / rounds.length * 100)}</div>
        <div class="quiz-legend"><span class="clear">통과 ${tally('clear')}</span><span class="unpassed">미통과 ${rounds.length - tally('clear')}</span>${tally('retry') ? `<span class="tried">풀었지만 미통과 ${tally('retry')}</span>` : ''}</div>
      </section>
      <div class="quiz-stages">${stages.map(stage => `<section id="quiz-stage-${stage.number - 1}" class="quiz-stage panel${quizFocus === stage.number - 1 ? ' current' : ''}" aria-label="스테이지 ${stage.number} 퀴즈">
        <div class="quiz-stage-head"><h2><span>S${stage.number}</span> ${safe(stage.title)}</h2><small>통과 ${stageClears(stage)}/10</small></div>
        <div class="quiz-chips">${stage.rounds.map(chip).join('')}</div></section>`).join('')}</div>`;
  }

  const practiceBack = () => (run.srs ? '학습 홈' : run.review ? '오답 노트' : run.quizMenu ? '퀴즈 목록' : '라운드 선택');

  function practiceHead(title, position, suffix) {
    const length = run.words.length;
    return `<header class="practice-head">
      ${back('exit-practice', practiceBack())}
      <div class="practice-title"><h1>${title === run.round?.label ? `<small>ROUND ${pad(run.round.index + 1)}</small> ${title}` : title}</h1><span>${run.review ? '오답 노트' : `STAGE ${pad(run.round.stage + 1)} ${safe(stages[run.round.stage]?.title || '')}${page === 'study' && run.stageRun !== undefined && data.settings.continuous ? ` · 스테이지 자동 ${run.round.index * 10 + run.index + 1}/100` : ''}`}</span></div>
      <div class="practice-meta"><span>${position} / ${length}</span><span>${suffix}</span></div>
      ${meter(position, length, '라운드 진행률')}
      </header>`;
  }

  function study() {
    const word = run.words[run.index];
    const last = run.index === run.words.length - 1;
    const status = run.auto.status;
    const automatic = status === 'playing';
    const nextRound = data.settings.continuous && !run.review;
    return `<section class="practice">
      ${practiceHead(run.review ? '오답 빠른 학습' : run.round.label, run.index + 1, '빠른 학습')}
      <div class="flashcard panel" aria-live="polite">
        <div class="word-line">${wordVisual(word)}<h2 class="word" lang="en">${safe(word.en)}</h2></div>
        <p class="meaning">${meaningText(word)}</p>
        ${audioButton(word, '단어 듣기')}
        ${example(word)}
      </div>
      <div class="auto-panel panel">
        <div class="auto-info"><strong>자동 학습</strong><span id="auto-status" class="visually-hidden" role="status">${status === 'paused' ? '일시 정지' : autoSummary() + (nextRound ? ' · 끝나면 다음 라운드' : '')}</span></div>
        ${run.review ? '' : modeToggle()}
        <button class="button compact" data-action="auto">${automatic ? '일시 정지' : status === 'paused' ? '계속 듣기' : '▶ 자동 학습 시작'}</button>
        ${status !== 'off' ? '<button class="button secondary compact" data-action="auto-stop">중지</button>' : ''}
        <button class="icon-button" data-action="settings" aria-label="자동 학습 설정" title="자동 학습 설정">⚙</button>
      </div>
      <div class="practice-actions">
        <button class="button secondary" data-action="prev" ${run.index === 0 ? 'disabled' : ''}><span aria-hidden="true">←</span> 이전</button>
        <button class="button secondary ${data.wrong[word.id] ? 'active' : ''}" data-action="flag" data-word="${word.id}" aria-pressed="${Boolean(data.wrong[word.id])}">오답 표시</button>
        <button class="button next" data-action="study-next">${last ? nextRound ? '다음 라운드' : '퀴즈 시작' : '다음 단어'} <span aria-hidden="true">→</span></button>
      </div>
      <p class="keyboard-hint"><kbd>←</kbd> <kbd>→</kbd> 카드 넘기기 · <kbd>Space</kbd> ${status === 'off' ? '단어 듣기' : '일시 정지 · 계속 듣기'} · <kbd>E</kbd> 예문 듣기</p>
    </section>`;
  }

  function quiz() {
    const { word, mode, choices, selected, wrongStatus } = run.questions[run.index];
    const answered = selected !== null;
    const correct = selected === word.id;
    const auto = run.quizAdvance;
    const nextLabel = run.index === run.words.length - 1 ? '결과 보기' : '다음 문제';
    const sentenceListening = mode === 'sentence-listening';
    const listening = mode === 'listening' || sentenceListening;
    const englishChoice = ['cloze', 'reverse', 'sentence-listening'].includes(mode);
    const titles = {
      meaning: '영어 뜻 고르기', listening: '발음 듣고 뜻 고르기', reverse: '뜻에 맞는 영어 고르기',
      cloze: '빈칸에 들어갈 표현 고르기', context: '문맥 속 표현의 뜻 고르기',
      'sentence-listening': '예문 듣고 들린 표현 고르기',
    };
    const promptText = mode === 'context' ? highlightedExample(word)
      : safe(mode === 'cloze' ? word.example.replace(/\[[^\]]+\]/, '______') : mode === 'reverse' ? word.ko : word.en);
    const prompt = listening
      ? audioButton(word, sentenceListening ? '예문 재생' : '발음 재생', 'secondary audio-prompt', sentenceListening ? 'example' : 'word')
      : `<h2 lang="${mode === 'reverse' ? 'ko' : 'en'}">${promptText}</h2>`;
    return `<section class="practice">
      ${practiceHead(run.srs ? '오늘의 복습' : run.review ? '오답 다시 풀기' : run.round.label, run.index + 1, `${run.points} XP · ${run.combo} 연속 정답`)}
      <div class="quiz-card panel"><div class="quiz-prompt-head"><span class="type-tag">${titles[mode]}</span>
        ${answered ? '' : `<div class="quiz-clock">
          <span class="quiz-countdown" data-quiz-countdown>${auto.enabled ? `남은 시간 ${Math.ceil(auto.remaining / 1000)}초` : '타이머 일시 정지'}</span>
          <button class="button secondary compact" data-action="quiz-auto">${auto.enabled ? '일시 정지' : '타이머 재개'}</button>
        </div>`}</div>${prompt}
      ${mode === 'cloze' && !answered ? delayedTranslation(word.translation || word.ko, 'p', 'example') : ''}</div>
      <div class="choices${hoverQuestion === run.questions[run.index] ? '' : ' rest'}" aria-label="답 선택">${choices.map((option, i) => `
        <button class="choice panel ${answered && option.id === word.id ? 'right' : answered && option.id === selected ? 'wrong' : ''}"
           data-action="answer" data-word="${option.id}" aria-disabled="${answered}">
           <span class="round-index" aria-hidden="true">${i + 1}</span><span lang="${englishChoice ? 'en' : 'ko'}">
             ${safe(englishChoice ? option.en : option.ko)}
           </span><span class="choice-key" aria-hidden="true">${choiceArrows[i]}</span>
        </button>`).join('')}</div>
      ${answered ? `<section class="feedback ${correct ? '' : 'error'}" aria-label="해설">
        <div class="feedback-explanation">
          <p role="status">${wordVisual(word, 'answer-visual')}<strong>${correct ? wrongStatus === 'cleared' ? '정답! 오답 노트에서 뺐어요.' : wrongStatus === 'progress' ? `정답! 한 번 더 맞히면 오답 노트에서 빠져요.` :  '정답!' : selected === 'timeout' ? '시간 초과 · 오답 노트에 담았어요.' : '오답 노트에 담았어요.'}</strong> <span lang="en">${safe(word.en)}</span> · ${meaningText(word)}</p>
          ${word.example ? `<p class="feedback-example" lang="en">${highlightedExample(word)}</p>` : ''}
          ${word.translation ? `<p class="feedback-translation" lang="ko">${safe(word.translation)}</p>` : ''}
        </div>
        <div class="feedback-actions">
          <span class="quiz-countdown" data-quiz-countdown>${auto.enabled ? `${Math.ceil(auto.remaining / 1000)}초 후 ${nextLabel}` : '자동 넘김 일시 정지'}</span>
          <button class="button secondary compact" data-action="quiz-auto">${auto.enabled ? '일시 정지' : '자동 넘김 재개'}</button>
          <button class="button compact" data-action="quiz-next">${nextLabel} <span aria-hidden="true">→</span></button>
        </div>
      </section>` : ''}
      <p class="keyboard-hint"><kbd>1</kbd>–<kbd>4</kbd> 또는 <kbd>←</kbd><kbd>↓</kbd><kbd>→</kbd><kbd>↑</kbd> 답 선택${listening && !answered ? ' · <kbd>Space</kbd> 다시 듣기' : ''}</p>
    </section>`;
  }

  const choiceKeys = ['ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowUp'];
  const choiceArrows = ['←', '↓', '→', '↑'];

  function nextStageRound(fromStage) {
    for (let i = 1; i <= stages.length; i++) {
      const stage = stages[(fromStage + i) % stages.length];
      const round = stage.rounds.find(item => !cleared(item));
      if (round) return round;
    }
    return null;
  }

  function result() {
    const missed = run.questions.filter(question => question.selected !== question.word.id).map(question => question.word);
    const total = run.questions.length;
    const score = total - missed.length;
    const passed = score >= 8;
    const badge = run.review ? '복습 완료' : passed ? '라운드 통과!' : '라운드 완료';
    let heading = badge;
    let message = '10문제 중 8개를 맞히면 라운드를 통과해요.';
    let next;
    let nextLabel = '다음 라운드';
    let reviewNext = '';
    if (run.review) {
      message = run.srs ? '맞힌 단어는 더 긴 간격으로, 틀린 단어는 내일 다시 나와요.' : '두 번 연속 맞힌 단어는 오답 노트에서 빠졌어요.';
      const left = mistakes().length;
      const due = dueWords().length;
      const round = recommendedRound();
      reviewNext = due
        ? `<button class="button ${missed.length ? 'secondary' : ''}" data-action="srs">남은 복습 ${Math.min(due, 10)}개 <span aria-hidden="true">→</span></button>`
        : left
        ? `<button class="button ${missed.length ? 'secondary' : ''}" data-action="review">남은 오답 ${Math.min(left, 10)}개 복습 <span aria-hidden="true">→</span></button>`
        : `<button class="button ${missed.length ? 'secondary' : ''}" data-action="learn" data-round="${round.id}">다음 학습: ${safe(round.label)} <span aria-hidden="true">→</span></button>`;
      const stageNext = nextStageRound(stageIndex);
      if (stageNext && (due || left || stageNext.id !== round.id)) {
        reviewNext += `<button class="button secondary" data-action="learn" data-round="${stageNext.id}">다음 스테이지: ${pad(stageNext.stage + 1)}. ${safe(stages[stageNext.stage].title)} <span aria-hidden="true">→</span></button>`;
      }
    } else {
      next = rounds[rounds.indexOf(run.round) + 1];
      if (passed) {
        if (rounds.every(cleared)) {
          heading = '1,000단어 코스 완료!';
          message = '10개 스테이지를 모두 통과했어요.';
          next = null;
        } else if (stageClears(stages[run.round.stage]) === 10) {
          heading = `스테이지 ${pad(run.round.stage + 1)} 통과!`;
          next = nextStageRound(run.round.stage);
          nextLabel = `다음 스테이지: ${pad(next.stage + 1)}. ${safe(stages[next.stage].title)}`;
          message = '이 스테이지의 10개 라운드를 모두 통과했어요.';
        } else {
          const stageRounds = stages[run.round.stage].rounds;
          const after = stageRounds.indexOf(run.round) + 1;
          next = [...stageRounds.slice(after), ...stageRounds.slice(0, after)].find(round => !cleared(round)) || recommendedRound();
          if (next.index < run.round.index) nextLabel = `남은 라운드: ${safe(next.label)}`;
          message = next.index < run.round.index ? '아직 통과하지 못한 라운드가 남아 있어요.' : '다음 라운드의 새 단어에 도전해 보세요.';
        }
      }
      if (run.quizMenu) {
        next = nextQuiz(run.round);
        if (next) nextLabel = `다음 퀴즈: S${next.stage + 1} R${next.index + 1}`;
        if (passed && !rounds.every(cleared)) message = next ? '이어서 다음 퀴즈도 풀어 보세요.' : '지금 풀 수 있는 퀴즈를 모두 마쳤어요.';
      }
    }
    return `<section class="practice">
      ${back('exit-practice', practiceBack())}
      <div class="results panel">
        <span class="stage-icon ${passed || run.review ? 'sage' : 'gold'}" aria-hidden="true">${passed || run.review ? '✦' : '✓'}</span>
        <h1>${heading}</h1>
        <p>${message}</p>
        <div class="results-metrics"><div><strong>${score} / ${total}</strong><small>정답</small></div><div><strong>${run.bestCombo}</strong><small>최고 콤보</small></div><div><strong>+${run.points}</strong><small>획득 XP</small></div></div>
        <div class="practice-actions">
          ${missed.length ? `<button class="button" data-action="retry-missed">틀린 단어 ${missed.length}개 다시 보기</button>` : ''}
          <button class="button secondary" data-action="retry">${run.review ? '이 퀴즈 다시 풀기' : '라운드 다시 풀기'}</button>
          ${next ? `<button class="button ${missed.length ? 'secondary' : ''}" data-action="${run.quizMenu ? 'play" data-quiz="1' : run.autoNext ? 'learn" data-auto="1' : 'learn'}" data-round="${next.id}">${nextLabel} <span aria-hidden="true">→</span></button>` : ''}
          ${reviewNext}
        </div>
      </div>
      ${missed.length ? `<div class="results-list"><div class="section-title"><h2>이번에 틀린 단어</h2></div><div class="word-list">${missed.map(word => wordRow(word)).join('')}</div></div>` : ''}
    </section>`;
  }

  function wordRow(word, removable = false) {
    const stage = stages[word.stage];
    return `<div class="word-row panel">
        ${wordVisual(word, 'list-visual')}
        <div class="word-details"><strong lang="en">${safe(word.en)}</strong><p>${meaningText(word)}</p></div>
        ${removable && data.wrong[word.id]?.streak ? `<span class="streak-badge" title="연속 ${clearStreak}번 맞히면 오답 노트에서 빠져요">${data.wrong[word.id].streak}/${clearStreak} 맞힘</span>` : ''}
        <span class="round-status">STAGE ${pad(stage.number)}</span>
        <button class="icon-button" data-action="audio" data-word="${word.id}" aria-label="${safe(word.en)} 발음 듣기"><span class="sound-icon" aria-hidden="true"></span></button>
        ${removable ? `<button class="icon-button" data-action="remove" data-word="${word.id}" aria-label="${safe(word.en)} 오답 목록에서 지우기">×</button>` : ''}
      </div>`;
  }

  function libraryRows() {
    const query = library.search.trim().toLowerCase();
    const source = library.stage === 'all' ? words : stages[Number(library.stage)].rounds.flatMap(round => round.words);
    const matches = query ? source.filter(word => word.en.includes(query) || word.ko.toLowerCase().includes(query)) : source;
    const count = Math.ceil(matches.length / 20);
    return `<p class="library-count" role="status">${matches.length.toLocaleString('ko')}개</p>
      <div class="word-list">${matches.slice(library.page * 20, library.page * 20 + 20).map(word => wordRow(word)).join('') || '<p class="empty panel">검색 결과가 없어요.</p>'}</div>
      ${count > 1 ? `<div class="pagination"><button class="button secondary compact" data-action="library-prev" ${library.page === 0 ? 'disabled' : ''}>이전</button>
        <span>${library.page + 1} / ${count}</span><button class="button secondary compact" data-action="library-next" ${library.page + 1 >= count ? 'disabled' : ''}>다음</button></div>` : ''}`;
  }

  function libraryView() {
    return pageHead('단어장', '1,000개의 영어 단어와 표현을 뜻으로도 검색할 수 있어요.') + `
      <div class="input-row">
        <input type="search" id="word-search" aria-label="단어와 뜻 검색" placeholder="영어 단어 또는 한국어 뜻" value="${safe(library.search)}">
        <select id="library-stage" aria-label="스테이지 필터"><option value="all">전체 스테이지</option>
          ${stages.map((stage, i) => `<option value="${i}" ${String(i) === library.stage ? 'selected' : ''}>${pad(stage.number)}. ${stage.title}</option>`).join('')}
        </select>
      </div><div id="library-content">${libraryRows()}</div>`;
  }

  function mistakesView() {
    const entries = mistakes();
    return pageHead('오답 노트', '틀리거나 오답 표시한 단어를 모아 다시 연습하세요. 두 번 연속 맞히면 빠져요.') + (entries.length ? `
      <div class="input-row">
        <button class="button" data-action="review">오답 ${Math.min(entries.length, 10)}개 학습 <span aria-hidden="true">→</span></button>
        <button class="button secondary" data-action="review-play">바로 퀴즈</button>
        <span class="library-count">복습할 단어 ${entries.length}개</span>
      </div>
      <div class="word-list">${entries.map(word => wordRow(word, true)).join('')}</div>`
      : `<div class="empty panel"><p>복습할 단어가 아직 없어요.</p><button class="button secondary" data-nav="home">학습 홈으로</button></div>`);
  }

  function studioView() {
    const stage = stages[studio.stage];
    const round = stage.rounds[studio.round];
    const word = round.words[studio.index];
    return pageHead('영상 스튜디오', '게임의 10단어 라운드를 유튜브 학습 영상으로 재사용하세요.') + `
      <div class="studio-grid">
        <div class="studio-preview">
          <div class="video-frame ${studio.format === 'short' ? 'portrait' : ''}">
            <div class="video-top"><span>WORD RALLY</span><span>STAGE ${pad(stage.number)} · R${pad(round.index + 1)}</span></div>
            <div class="video-center" aria-live="off"><div class="video-word-line">${wordVisual(word, 'video-visual')}<b lang="en">${safe(word.en)}</b></div><p>${safe(word.ko)}</p><p class="video-example" lang="en">${highlightedExample(word)}</p>${delayedTranslation(word.translation, 'p', 'video-translation')}</div>
            <div class="video-bottom">${meter(studio.index + 1, 10, '영상 미리보기 진행률')} ${pad(studio.index + 1)} / 10 · ${round.label}</div>
          </div>
          <div class="video-controls">
            <button class="icon-button" data-action="video-prev" aria-label="이전 단어" ${studio.index === 0 ? 'disabled' : ''}>‹</button>
            <button class="button" data-action="video-toggle">${studio.playing ? '일시 정지' : '▶ 미리보기 재생'}</button>
            <button class="icon-button" data-action="video-next" aria-label="다음 단어" ${studio.index === 9 ? 'disabled' : ''}>›</button>
            ${audioButton(word, '단어', 'secondary compact')}
            ${audioButton(word, '예문', 'secondary compact', 'example')}
          </div>
        </div>
        <div class="studio-settings panel">
          <label>스테이지<select id="studio-stage">${stages.map((s, i) => `<option value="${i}" ${i === studio.stage ? 'selected' : ''}>${pad(s.number)}. ${s.title}</option>`).join('')}</select></label>
          <label>라운드<select id="studio-round">${stage.rounds.map((r, i) => `<option value="${i}" ${i === studio.round ? 'selected' : ''}>${pad(i + 1)}. ${r.label}</option>`).join('')}</select></label>
          <label>영상 비율<select id="studio-format"><option value="wide">16:9 · 가로 영상</option><option value="short" ${studio.format === 'short' ? 'selected' : ''}>9:16 · 쇼츠</option></select></label>
          <button class="button" data-action="export">HyperFrames 프로젝트 받기 ↓</button>
          <p>단어 10개 · 예문 10개 · 영어 음성 포함<br>ZIP을 풀면 편집용 HTML, 음성, 자막이 있습니다.</p>
        </div>
      </div>`;
  }

  function render() {
    clearTimeout(translationTimer);
    header();
    const views = {
      home, stages: () => pageHead('스테이지', '스테이지마다 100단어 · 라운드마다 10단어.') +
        `<div class="stage-cards all-stages">${stages.map(stageCard).join('')}</div>`,
      stage: stageView, quizzes: quizzesView, study, quiz, result, library: libraryView, mistakes: mistakesView, studio: studioView,
    };
    main.innerHTML = views[page]();
    const translation = main.querySelector('[data-translation]');
    if (translation) {
      const deadline = page === 'studio' ? studio.revealAt : run.revealAt;
      const reveal = () => translation.removeAttribute('aria-hidden');
      const remaining = deadline - performance.now();
      if (remaining > 0) translationTimer = setTimeout(reveal, remaining);
      else reveal();
    }
  }

  function advanceCard() {
    if (run.index + 1 < run.words.length) {
      showCard(run.index + 1);
      return;
    }
    if (run.review || !data.settings.continuous) {
      beginQuiz();
      return;
    }
    // '단어만' 모드: 퀴즈 없이 다음 라운드로. 스테이지 자동 학습은 그 스테이지에서 끝난다.
    const { round, stageRun } = run;
    const list = stageRun !== undefined ? stages[stageRun].rounds : rounds;
    const next = list[list.indexOf(round) + 1];
    delete data.positions[round.id];
    if (next) {
      begin(next, undefined, { auto: run.auto.status === 'playing', stageRun });
      return;
    }
    save();
    stageIndex = round.stage;
    setPage('stage');
    toast(`스테이지 ${pad(stageIndex + 1)} 단어 학습을 마쳤어요. 라운드 퀴즈로 확인해 보세요.`);
  }

  const autoParts = word => ({ full: ['word', 'meaning', 'example'], both: ['word', 'example'], word: ['word'] }[data.settings.autoMode] || ['word'])
    .filter(kind => kind !== 'example' || word.example);
  const autoSummary = () => ({ full: '단어 → 뜻 → 예문 → 다음 카드', both: '단어 → 예문 → 다음 카드', word: '단어 → 다음 카드' }[data.settings.autoMode] || '단어 → 다음 카드');

  function updateAutoStatus(message) {
    const node = main.querySelector('#auto-status');
    if (node) node.textContent = message;
  }

  function pauseStudy() {
    if (page !== 'study' || run.auto.status !== 'playing') return;
    const auto = run.auto;
    if (activeAudio?.owner === auto) auto.offset = speaker.currentTime;
    auto.status = 'paused';
    auto.ticket += 1;
    clearTimeout(timer);
    stopAudio();
  }

  async function playStudy() {
    const auto = run.auto;
    const ticket = ++auto.ticket;
    const current = () => page === 'study' && run.auto === auto && auto.status === 'playing' && auto.ticket === ticket;
    const word = run.words[run.index];
    const parts = autoParts(word);
    const steps = Array.from({ length: data.settings.repeat }, () => parts).flat();
    if (auto.step >= steps.length) {
      const gap = data.settings.gap * 1000;
      const duration = word.translation ? Math.max(gap, run.revealAt + translationReadTime - performance.now()) : gap;
      updateAutoStatus(duration > gap ? '번역 확인 후 다음 카드' : `다음 카드까지 ${data.settings.gap}초`);
      rest(duration, () => { if (current()) advanceCard(); });
      return;
    }
    const kind = steps[auto.step];
    const repetition = Math.floor(auto.step / parts.length) + 1;
    updateAutoStatus(`${{ example: '예문', meaning: '뜻' }[kind] || '단어'} 듣는 중 · ${repetition}/${data.settings.repeat}회`);
    const complete = await pronounce(word, { kind, offset: auto.offset, owner: auto, report: kind !== 'meaning' });
    if (!current()) return;
    if (!complete && kind !== 'meaning') {
      pauseStudy();
      render();
      return;
    }
    auto.step += 1;
    auto.offset = 0;
    if (auto.step < steps.length) {
      rest(350, () => { if (current()) playStudy(); });
    } else {
      playStudy();
    }
  }

  function playManual(word, kind = 'word') {
    if (page === 'study' && run.auto.status === 'playing') {
      pauseStudy();
      render();
      main.querySelector(`[data-action="audio"][data-kind="${kind}"]`)?.focus({ preventScroll: true });
    }
    if (page === 'studio' && studio.playing) {
      studio.playing = false;
      showStudioWord();
      main.querySelector(`[data-action="audio"][data-kind="${kind}"]`)?.focus({ preventScroll: true });
    }
    pronounce(word, { kind });
  }

  function showCard(index) {
    clearTimeout(timer);
    stopAudio();
    run.index = index;
    run.revealAt = performance.now() + translationDelay;
    run.auto.ticket += 1;
    run.auto.step = 0;
    run.auto.offset = 0;
    const word = run.words[index];
    if (!run.review) data.positions[run.round.id] = index;
    markSeen(word);
    save();
    render();
    if (run.auto.status === 'playing') playStudy();
    else if (run.auto.status === 'off' && data.settings.autoplay) pronounce(word, { report: false });
  }

  function begin(round, wordList = round.words, { play = false, resume = false, review = false, auto = false, srs = false, stageRun, startAt, quizMenu = false } = {}) {
    const start = startAt ?? (resume ? Math.min(round.words.length - 1, data.positions[round.id] || 0) : 0);
    run = { round, words: wordList, index: start, revealAt: performance.now() + translationDelay, auto: { status: auto ? 'playing' : 'off', ticket: 0, step: 0, offset: 0 }, review, srs, stageRun, quizMenu };
    if (!review) {
      stageIndex = round.stage;
      // 퀴즈 메뉴에서 푼 지난 라운드가 '이어서 학습' 위치를 바꾸지 않게 한다.
      if (!quizMenu) {
        data.lastByCourse[data.course] = round.id;
        save();
      }
    }
    if (play) beginQuiz();
    else {
      setPage('study');
      showCard(start);
    }
  }

  function shuffle(list) {
    const result = [...list];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  const meaningParts = word => word.ko.split(',').map(part => part.trim().replace(/^[~\s]+/, ''));

  function buildQuestion(word, index, wordList) {
    const coreModes = ['meaning', 'listening', 'reverse', 'cloze', 'listening'];
    const advancedModes = ['context', 'sentence-listening', 'cloze', 'reverse', 'sentence-listening'];
    const expertModes = ['context', 'sentence-listening', 'cloze', 'sentence-listening', 'reverse'];
    const modes = wordList.length === 1 ? ['meaning'] : word.course === '700' || !word.course ? coreModes : ['900', '990'].includes(word.course) ? expertModes : advancedModes;
    const requested = modes[index % modes.length];
    const mode = requested === 'cloze' && !word.example ? 'reverse' : requested;
    const seenMeanings = new Set(meaningParts(word));
    const stage = stages[word.stage];
    const distractors = [];
    const sameType = word.pos ? wordList.filter(other => other.pos === word.pos) : wordList;
    const sentence = mode === 'sentence-listening' ? word.example.replace(/[\[\]]/g, '').toLowerCase() : '';
    const pool = [...shuffle(sameType), ...shuffle(stage.rounds.flatMap(round => round.words)), ...shuffle(words)];
    for (const other of pool) {
      const meanings = meaningParts(other);
      if (other.id === word.id || sentence.includes(other.en) || meanings.some(meaning => seenMeanings.has(meaning))) continue;
      distractors.push(other);
      meanings.forEach(meaning => seenMeanings.add(meaning));
      if (distractors.length === 3) break;
    }
    return { word, mode, choices: shuffle([word, ...distractors]), selected: null };
  }

  function beginQuiz() {
    // 자동 학습 중이었다면 퀴즈 뒤 다음 라운드도 자동으로 이어 듣는다.
    if (run.auto.status === 'playing') run.autoNext = true;
    run.auto.status = 'off';
    run.index = 0;
    run.revealAt = performance.now() + translationDelay;
    run.points = 0;
    run.combo = 0;
    run.bestCombo = 0;
    run.quizAdvance = { enabled: true, deadline: null, remaining: data.settings.quizLimit * 1000 };
    run.questions = shuffle(run.words).map((word, index) => buildQuestion(word, index, run.words));
    if (!run.review && !run.quizMenu) {
      delete data.positions[run.round.id];
      save();
    }
    setPage('quiz');
    // 화면이 꺼진 채 퀴즈에 도착하면 시간 초과로 틀리지 않게 멈춰 두고 기다린다.
    if (document.hidden) {
      pauseQuizAdvance();
      render();
      return;
    }
    playQuestion();
    scheduleQuizAdvance();
  }

  function playQuestion() {
    const question = run.questions[run.index];
    if (data.settings.autoplay && ['listening', 'sentence-listening'].includes(question.mode)) {
      pronounce(question.word, { report: false, kind: question.mode === 'sentence-listening' ? 'example' : 'word' });
    }
  }

  function scheduleQuizAdvance() {
    const auto = run.quizAdvance;
    const question = run.questions[run.index];
    if (!auto.enabled) return;
    clearTimeout(quizTimer);
    auto.deadline = performance.now() + auto.remaining;
    const nextLabel = run.index === run.words.length - 1 ? '결과 보기' : '다음 문제';
    const answering = question.selected === null;
    function tick() {
      if (page !== 'quiz' || run.quizAdvance !== auto ||
          run.questions[run.index] !== question || auto.deadline === null) return;
      const remaining = auto.deadline - performance.now();
      if (remaining <= 0) {
        if (answering) answer(null);
        else advanceQuiz();
        return;
      }
      const seconds = Math.ceil(remaining / 1000);
      main.querySelector('[data-quiz-countdown]').textContent = answering ? `남은 시간 ${seconds}초` : `${seconds}초 후 ${nextLabel}`;
      quizTimer = setTimeout(tick, Math.max(16, remaining - (seconds - 1) * 1000));
    }
    tick();
  }

  function pauseQuizAdvance() {
    const auto = run.quizAdvance;
    clearTimeout(quizTimer);
    if (auto.deadline !== null) auto.remaining = Math.max(0, auto.deadline - performance.now());
    auto.deadline = null;
    auto.enabled = false;
  }

  function toggleQuizAdvance() {
    if (run.quizAdvance.enabled) pauseQuizAdvance();
    else run.quizAdvance.enabled = true;
    render();
    main.querySelector('[data-action="quiz-auto"]').focus({ preventScroll: true });
    scheduleQuizAdvance();
  }

  function answer(id) {
    const question = run.questions[run.index];
    if (question.selected !== null || (id !== null && !question.choices.some(choice => choice.id === id))) return;
    clearTimeout(quizTimer);
    run.quizAdvance.deadline = null;
    run.quizAdvance.remaining = quizFeedbackTime;
    question.selected = id ?? 'timeout';
    stopAudio();
    markSeen(question.word);
    scheduleReview(question.word, id === question.word.id);
    if (id === question.word.id) {
      run.combo += 1;
      run.bestCombo = Math.max(run.bestCombo, run.combo);
      run.points += 100 + 20 * Math.min(run.combo - 1, 5);
      question.wrongStatus = creditWrong(question.word);
      sound('right');
    } else {
      run.combo = 0;
      addWrong(question.word, true);
      sound('wrong');
    }
    save();
    render();
    main.querySelector('[data-action="quiz-next"]').focus({ preventScroll: true });
    main.querySelector('.feedback').scrollIntoView({ block: 'nearest' });
    scheduleQuizAdvance();
  }

  function advanceQuiz() {
    if (run.questions[run.index].selected === null) return;
    clearTimeout(quizTimer);
    run.quizAdvance.deadline = null;
    run.quizAdvance.remaining = data.settings.quizLimit * 1000;
    stopAudio();
    if (run.index + 1 < run.questions.length) {
      run.index += 1;
      run.revealAt = performance.now() + translationDelay;
      render();
      main.focus({ preventScroll: true });
      main.querySelector('.quiz-card').scrollIntoView({ block: 'nearest' });
      playQuestion();
      scheduleQuizAdvance();
      return;
    }
    const score = run.questions.filter(question => question.selected === question.word.id).length;
    if (!run.review) data.rounds[run.round.id] = Math.max(score, data.rounds[run.round.id] || 0);
    data.pointsByCourse[data.course] += run.points;
    save();
    setPage('result');
    sound('finish');
  }

  function showStudioWord(focusAction, newCard = false) {
    clearTimeout(timer);
    stopAudio();
    const ticket = ++studio.ticket;
    if (newCard) studio.revealAt = performance.now() + translationDelay;
    render();
    if (focusAction) main.querySelector(`[data-action="${focusAction}"]`)?.focus({ preventScroll: true });
    if (!studio.playing) return;
    const word = stages[studio.stage].rounds[studio.round].words[studio.index];
    const current = () => page === 'studio' && studio.playing && studio.ticket === ticket;
    const start = performance.now();
    const next = () => {
      if (!current()) return;
      if (studio.index >= 9) studio.playing = false;
      else studio.index += 1;
      showStudioWord(undefined, studio.playing);
    };
    async function part(kind) {
      const played = await pronounce(word, { kind, rate: 1 });
      if (!current()) return;
      if (played && kind === 'word' && word.example) {
        timer = setTimeout(() => part('example'), 350);
      } else if (played) {
        timer = setTimeout(next, Math.max(700, 5000 - (performance.now() - start)));
      } else {
        studio.playing = false;
        showStudioWord();
      }
    }
    part('word');
  }

  function updateSettingsControls() {
    dialog.querySelector('#auto-speak').checked = data.settings.autoplay;
    dialog.querySelector('#effects').checked = data.settings.effects;
    dialog.querySelector('#speech-rate').value = data.settings.rate;
    dialog.querySelector('#auto-mode').value = data.settings.autoMode;
    dialog.querySelector('#auto-repeat').value = data.settings.repeat;
    dialog.querySelector('#study-gap').value = data.settings.gap;
    dialog.querySelector('#auto-continue').checked = data.settings.continuous;
    dialog.querySelector('#quiz-limit').value = data.settings.quizLimit;
  }

  function openSettings() {
    pauseStudy();
    if (page === 'quiz' && run.quizAdvance.deadline !== null) pauseQuizAdvance();
    if (page === 'studio') studio.playing = false;
    setPage(page, false);
    updateSettingsControls();
    dialog.showModal();
  }

  const actions = {
    stage: button => {
      stageIndex = Number(button.dataset.index);
      window.RALLY_PRONUNCIATION.preload(stages[stageIndex].audioBank).catch(() => {});
      setPage('stage');
    },
    'quiz-stage': button => {
      setPage('quizzes');
      quizFocus = Number(button.dataset.index);
      render();
      main.querySelector(`#quiz-stage-${button.dataset.index}`).scrollIntoView({ block: 'start' });
    },
    'all-stages': () => setPage('stages'),
    'exit-practice': () => setPage(run.srs ? 'home' : run.review ? 'mistakes' : run.quizMenu ? 'quizzes' : 'stage'),
    learn: button => {
      begin(byRound.get(button.dataset.round), undefined, {
        resume: Boolean(button.dataset.resume), auto: Boolean(button.dataset.auto),
      });
    },
    play: button => begin(byRound.get(button.dataset.round), undefined, { play: true, quizMenu: Boolean(button.dataset.quiz) }),
    prev: () => { if (run.index > 0) showCard(run.index - 1); },
    'study-next': () => advanceCard(),
    auto: () => {
      if (run.auto.status === 'playing') pauseStudy();
      else run.auto.status = 'playing';
      render();
      main.querySelector('[data-action="auto"]').focus({ preventScroll: true });
      if (run.auto.status === 'playing') playStudy();
    },
    'auto-stop': () => {
      pauseStudy();
      stopAudio();
      run.auto.status = 'off';
      run.auto.step = 0;
      run.auto.offset = 0;
      render();
      main.querySelector('[data-action="auto"]').focus({ preventScroll: true });
    },
    audio: button => playManual(byWord.get(button.dataset.word), button.dataset.kind),
    flag: button => {
      const word = byWord.get(button.dataset.word);
      if (data.wrong[word.id]) delete data.wrong[word.id];
      else addWrong(word, false);
      save();
      header();
      button.setAttribute('aria-pressed', Boolean(data.wrong[word.id]));
      button.classList.toggle('active', Boolean(data.wrong[word.id]));
    },
    remove: button => {
      delete data.wrong[button.dataset.word];
      save();
      render();
      main.focus();
    },
    answer: button => answer(button.dataset.word),
    'quiz-auto': toggleQuizAdvance,
    'stage-auto': button => {
      const stageRun = Number(button.dataset.index);
      const resume = !button.dataset.restart && stageResume(stages[stageRun]);
      begin(resume ? resume.round : stages[stageRun].rounds[0], undefined, { auto: true, stageRun, startAt: resume ? resume.index : 0 });
    },
    'study-mode': button => {
      data.settings.continuous = button.dataset.mode === 'words';
      save();
      render();
      main.querySelector(`[data-action="study-mode"][data-mode="${button.dataset.mode}"]`)?.focus({ preventScroll: true });
    },
    'quiz-next': advanceQuiz,
    retry: beginQuiz,
    'retry-missed': () => begin(null, run.questions.filter(question => question.selected !== question.word.id)
      .map(question => question.word), { review: true }),
    review: () => begin(null, mistakes().slice(0, 10), { review: true }),
    srs: () => begin(null, dueWords().slice(0, 10), { review: true, play: true, srs: true }),
    'review-play': () => begin(null, mistakes().slice(0, 10), { review: true, play: true }),
    settings: openSettings,
    account: () => (account ? openSettings() : actions['sign-in']()),
    'sign-in': async () => {
      const { error } = await sync.signIn();
      if (error) toast('로그인을 시작하지 못했어요. 잠시 뒤 다시 시도해 주세요.');
    },
    'sign-out': async () => {
      try { await sync.signOut(); } catch { toast('로그아웃 중 문제가 있었어요.'); }
      account = null;
      dialog.close();
      header();
      toast('로그아웃했어요. 기록은 이 기기에 남아 있어요.');
    },
    sound: () => { data.settings.effects = !data.settings.effects; save(); header(); },
    'library-prev': () => changeLibraryPage(-1),
    'library-next': () => changeLibraryPage(1),
    'video-prev': () => { studio.index -= 1; showStudioWord('video-prev', true); },
    'video-next': () => { studio.index += 1; showStudioWord('video-next', true); },
    'video-toggle': () => {
      studio.playing = !studio.playing;
      if (studio.playing && studio.index === 9) studio.index = 0;
      showStudioWord('video-toggle', studio.playing);
    },
    export: async button => {
      button.disabled = true;
      try {
        await window.RALLY_VIDEO.download(stages[studio.stage], stages[studio.stage].rounds[studio.round], studio.format);
        toast('HyperFrames용 ZIP 다운로드를 시작했어요.');
      } catch (error) {
        toast(error.message);
      } finally {
        button.disabled = false;
      }
    },
  };

  function changeLibraryPage(step) {
    library.page += step;
    document.querySelector('#library-content').innerHTML = libraryRows();
    document.querySelector('#library-content .word-row')?.scrollIntoView({ block: 'nearest' });
    main.querySelector(`[data-action="library-${step < 0 ? 'prev' : 'next'}"]:not(:disabled)`)?.focus({ preventScroll: true });
  }

  function changeCourse(score) {
    if (score === data.course) return;
    data.course = score;
    ({ stages, rounds, words } = courses[score]);
    stageIndex = 0;
    run = null;
    Object.assign(library, { search: '', stage: 'all', page: 0 });
    Object.assign(studio, { stage: 0, round: 0, index: 0 });
    save();
    setPage('home');
    window.RALLY_PRONUNCIATION.preload(stages[recommendedRound().stage].audioBank).catch(() => {});
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('button[data-nav], button[data-action], button[data-course]');
    if (!button || button.disabled) return;
    if (button.dataset.course) changeCourse(button.dataset.course);
    else if (button.dataset.nav) setPage(button.dataset.nav);
    else actions[button.dataset.action]?.(button);
  });

  document.addEventListener('input', event => {
    if (event.target.id !== 'word-search') return;
    library.search = event.target.value;
    library.page = 0;
    document.querySelector('#library-content').innerHTML = libraryRows();
  });

  document.addEventListener('change', event => {
    const input = event.target;
    if (input.id === 'library-stage') {
      library.stage = input.value;
      library.page = 0;
      document.querySelector('#library-content').innerHTML = libraryRows();
    }
    if (input.id.startsWith('studio-')) {
      const setting = input.id.slice(7);
      studio[setting] = setting === 'format' ? input.value : Number(input.value);
      if (setting === 'stage') studio.round = 0;
      studio.index = 0;
      studio.playing = false;
      showStudioWord(undefined, true);
      document.getElementById(input.id)?.focus({ preventScroll: true });
    }
    if (!dialog.contains(input)) return;
    if (input.id === 'auto-speak') data.settings.autoplay = input.checked;
    if (input.id === 'effects') data.settings.effects = input.checked;
    if (input.id === 'speech-rate') data.settings.rate = Number(input.value);
    if (input.id === 'auto-mode') data.settings.autoMode = input.value;
    if (input.id === 'auto-repeat') data.settings.repeat = Number(input.value);
    if (input.id === 'study-gap') data.settings.gap = Number(input.value);
    if (input.id === 'auto-continue') data.settings.continuous = input.checked;
    if (input.id === 'quiz-limit') {
      data.settings.quizLimit = Number(input.value);
      if (page === 'quiz' && run.questions[run.index].selected === null) {
        run.quizAdvance.remaining = data.settings.quizLimit * 1000;
      }
    }
    if (page === 'study' && ['auto-mode', 'auto-repeat'].includes(input.id)) {
      run.auto.step = 0;
      run.auto.offset = 0;
    }
    save();
    if (input.id === 'auto-continue' && ['home', 'stage', 'study'].includes(page)) render();
    else header();
  });

  document.addEventListener('pointermove', () => {
    const question = page === 'quiz' && run?.questions?.[run.index];
    if (!question || hoverQuestion === question) return;
    hoverQuestion = question;
    main.querySelector('.choices.rest')?.classList.remove('rest');
  });

  document.addEventListener('keydown', event => {
    if (dialog.open || event.repeat || event.altKey || event.ctrlKey || event.metaKey ||
      event.target.closest?.('input, select, textarea, [contenteditable="true"]')) return;
    if (page === 'study') {
      if (event.key === 'ArrowLeft') actions.prev();
      else if (event.key === 'ArrowRight') advanceCard();
      // 자동 학습 중이면 스페이스로 일시 정지·계속 듣기, 아니면 단어 듣기.
      else if (event.code === 'Space' && run.auto.status !== 'off') actions.auto();
      else if (event.code === 'Space' && !event.target.closest?.('button, a')) playManual(run.words[run.index]);
      else if (event.code === 'KeyE' && run.words[run.index].example) playManual(run.words[run.index], 'example');
      else return;
    } else if (page === 'quiz') {
      const question = run.questions[run.index];
      const slot = /^[1-4]$/.test(event.key) ? Number(event.key) - 1 : choiceKeys.indexOf(event.key);
      if (slot >= 0 && question.choices[slot]) answer(question.choices[slot].id);
      else if (event.code === 'Space' && ['listening', 'sentence-listening'].includes(question.mode) &&
        !event.target.closest?.('button, a')) {
        pronounce(question.word, { kind: question.mode === 'sentence-listening' ? 'example' : 'word' });
      }
      else return;
    } else return;
    event.preventDefault();
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    // 자동 학습은 화면이 꺼져도 계속 들려준다.
    if (page === 'quiz' && run.quizAdvance.deadline !== null) {
      pauseQuizAdvance();
      render();
    }
    if (page === 'studio' && studio.playing) {
      studio.playing = false;
      showStudioWord();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (!account) return;
    if (document.hidden) sync.flush().catch(() => {});
    else syncDown();
  });
  window.addEventListener('rally-sync-error', () => toast('학습 기록을 계정에 올리지 못했어요. 이 기기에는 저장돼요.'));

  render();
  window.RALLY_PRONUNCIATION.preload(stages[recommendedRound().stage].audioBank).catch(() => {});
  if (sync.enabled) {
    sync.start(user => {
      account = user;
      header();
      if (user) syncDown();
    });
  }
})();
