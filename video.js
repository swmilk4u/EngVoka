(() => {
  'use strict';

  const minimumScene = 5;
  const voiceStart = .33;
  const voiceGap = .35;
  const translationDelay = window.RALLY_TRANSLATION_DELAY_MS / 1000;
  const encoder = new TextEncoder();
  const pad = number => String(number).padStart(2, '0');
  const escape = value => value.replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);

  function composition(stage, round, format, scenes) {
    const portrait = format === 'short';
    const [width, height] = portrait ? [1080, 1920] : [1920, 1080];
    const length = scenes.at(-1).end;
    const episode = `${stage.course === '800' ? 'TOEIC 800 · ' : ''}STAGE ${pad(stage.number)} · ROUND ${pad(round.index + 1)}`;
    const timeline = scenes.map(({ word, start, end, clips }, index) => {
      const speech = clips.map(clip => `    <audio id="pronunciation-${index + 1}-${clip.kind}" class="clip" src="${clip.path}" data-start="${clip.start.toFixed(3)}" data-duration="${clip.duration.toFixed(3)}" data-track-index="1" data-volume="1"></audio>`).join('\n');
      const card = (from, to, translated) => `    <section id="card-${index + 1}-${translated ? 'translation' : 'english'}" class="clip card" data-start="${from.toFixed(3)}" data-duration="${(to - from).toFixed(3)}" data-track-index="0">
      <header><span>WORD RALLY<span class="dot">.</span></span><span>${episode}</span></header>
      <div class="lesson"><div class="word-line">${word.visual ? `<span class="word-visual" aria-hidden="true">${escape(word.visual)}</span>` : ''}<h1 lang="en">${escape(word.en)}</h1></div><p>${escape(word.ko)}</p><p class="example" lang="en">${escape(word.example).replace(/\[([^\]]+)\]/g, '<strong>$1</strong>')}</p><p class="translation" lang="ko"${translated ? '' : ' aria-hidden="true"'}>${escape(word.translation)}</p></div>
      <footer><div class="bar"><i style="width:${(index + 1) / round.words.length * 100}%"></i></div><span>${pad(index + 1)} / ${round.words.length}　·　${escape(round.label)}</span></footer>
    </section>`;
      const reveal = start + translationDelay;
      return [card(start, reveal, false), card(reveal, end, true), speech].join('\n');
    }).join('\n');
    return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <title>Word Rally · ${escape(round.label)}</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: "Segoe UI", "Malgun Gothic", sans-serif; }
    #rally-lesson { position: relative; isolation: isolate; width: ${width}px; height: ${height}px; overflow: hidden; background: #153d31; color: #fff; }
    .clip { position: absolute; inset: 0; }
    .card { padding: ${portrait ? '156px 80px 204px' : '91px 130px 92px'}; display: flex; flex-direction: column; background: radial-gradient(ellipse at 87% 5%, #376b50, #163d31 66%); }
    .card::after { content: ""; position: absolute; pointer-events: none; width: ${portrait ? 820 : 1050}px; aspect-ratio: 1; right: -350px; bottom: -560px; border-radius: 50%; border: 2px solid #ffffff48; box-shadow: 0 0 0 55px #ffffff0f, 0 0 0 110px #ffffff09; }
    header { display: flex; justify-content: space-between; gap: 20px; align-items: center; color: #dff487; font-weight: 800; font-size: ${portrait ? 26 : 36}px; letter-spacing: .1em; }
    header span:first-child { color: #fff; }
    header .dot { color: #dff487; }
    .lesson { flex: 1; min-height: 0; display: flex; flex-direction: column; justify-content: center; position: relative; z-index: 1; }
    h1 { color: #fff; letter-spacing: -.045em; font-size: ${portrait ? 105 : 133}px; line-height: 1.07; margin: 0; overflow-wrap: anywhere; }
    .word-line { display: flex; gap: ${portrait ? 24 : 30}px; align-items: center; }
    .word-line h1 { min-width: 0; }
    .word-visual { display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; min-width: 1.8em; min-height: 1.8em; padding: 0 .28em; border: 2px solid #ffffff36; border-radius: .4em; background: #ffffff17; letter-spacing: -.06em; white-space: nowrap; font: 400 ${portrait ? 63 : 78}px/1 "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif; }
    p { color: #e3ebdf; font-size: ${portrait ? 62 : 75}px; line-height: 1.29; letter-spacing: -.04em; margin: 32px 0 0; word-break: keep-all; overflow-wrap: anywhere; }
    .example { margin-top: ${portrait ? 52 : 35}px; color: #e6efe2; font-size: ${portrait ? 53 : 49}px; letter-spacing: -.02em; max-width: 96%; }
    .example strong { color: #dff487; }
    .translation { margin-top: ${portrait ? 25 : 16}px; color: #d6e3d7; font-size: ${portrait ? 43 : 37}px; max-width: 96%; }
    .translation[aria-hidden="true"] { visibility: hidden; }
    footer { z-index: 1; color: #e3ebdf; font-size: ${portrait ? 29 : 32}px; font-weight: 700; }
    .bar { height: 11px; overflow: hidden; border-radius: 20px; margin-bottom: 21px; background: #ffffff30; }
    .bar i { display: block; height: 100%; background: #dff487; }
  </style>
</head>
<body>
  <main id="rally-lesson" data-composition-id="rally-lesson" data-start="0" data-duration="${length.toFixed(3)}" data-width="${width}" data-height="${height}">
${timeline}
  </main>
</body>
</html>
`;
  }

  function makeCaptions(scenes) {
    function time(value) {
      const ms = Math.round(value * 1000);
      return `${pad(Math.floor(ms / 3_600_000))}:${pad(Math.floor(ms / 60_000) % 60)}:${pad(Math.floor(ms / 1000) % 60)},${String(ms % 1000).padStart(3, '0')}`;
    }
    return scenes.flatMap(({ word, start, end }, index) => {
      const reveal = start + translationDelay;
      const text = `${word.en} · ${word.ko}\n${word.example.replace(/\[|\]/g, '')}`;
      return [
        `${index * 2 + 1}\n${time(start)} --> ${time(reveal)}\n${text}\n`,
        `${index * 2 + 2}\n${time(reveal)} --> ${time(end)}\n${text}\n${word.translation}\n`,
      ];
    }).join('\n');
  }

  const crcTable = Uint32Array.from({ length: 256 }, (_, entry) => {
    let value = entry;
    for (let i = 0; i < 8; i++) value = (value >>> 1) ^ ((value & 1) ? 0xedb88320 : 0);
    return value;
  });

  function zip(files) {
    const locals = [];
    const directory = [];
    let offset = 0;
    let directorySize = 0;

    function header(size, fields) {
      const bytes = new Uint8Array(size);
      const view = new DataView(bytes.buffer);
      fields.forEach(([position, value, bits]) => {
        if (bits === 32) view.setUint32(position, value, true);
        else view.setUint16(position, value, true);
      });
      return bytes;
    }

    for (const [path, content] of files) {
      const name = encoder.encode(path);
      const bytes = typeof content === 'string' ? encoder.encode(content) : content;
      let checksum = 0xffffffff;
      for (const value of bytes) checksum = crcTable[(checksum ^ value) & 0xff] ^ (checksum >>> 8);
      checksum ^= 0xffffffff;
      const local = header(30, [
        [0, 0x04034b50, 32], [4, 20, 16], [12, 33, 16], [14, checksum, 32], [18, bytes.length, 32],
        [22, bytes.length, 32], [26, name.length, 16],
      ]);
      const central = header(46, [
        [0, 0x02014b50, 32], [4, 20, 16], [6, 20, 16], [14, 33, 16], [16, checksum, 32], [20, bytes.length, 32],
        [24, bytes.length, 32], [28, name.length, 16], [42, offset, 32],
      ]);
      locals.push(local, name, bytes);
      directory.push(central, name);
      offset += local.length + name.length + bytes.length;
      directorySize += central.length + name.length;
    }
    const end = header(22, [
      [0, 0x06054b50, 32], [8, files.length, 16], [10, files.length, 16], [12, directorySize, 32], [16, offset, 32],
    ]);
    return new Blob([...locals, ...directory, end], { type: 'application/zip' });
  }

  async function download(stage, round, format) {
    const voices = await Promise.all(round.words.map(word =>
      Promise.all(['word', 'example'].map(kind => window.RALLY_PRONUNCIATION.get(word.audioId || word.id, kind)))));
    let time = 0;
    const scenes = round.words.map((word, index) => {
      const [term, example] = voices[index];
      const start = time;
      const clips = [
        { ...term, kind: 'word', start: start + voiceStart, path: `assets/word-${pad(index + 1)}.mp3` },
        { ...example, kind: 'example', start: start + voiceStart + term.duration + voiceGap, path: `assets/example-${pad(index + 1)}.mp3` },
      ];
      time = Math.ceil((start + Math.max(minimumScene, voiceStart + term.duration + voiceGap + example.duration + .65)) * 10 - .0001) / 10;
      return { word, start, end: time, clips };
    });
    const base = `word-rally${stage.course === '800' ? '-800' : ''}-s${pad(stage.number)}-r${pad(round.index + 1)}-${format === 'short' ? '9x16' : '16x9'}`;
    const readme = [
      `Word Rally · ${stage.title} / ${round.label}`, '',
      '이 폴더는 HyperFrames용 학습 영상 프로젝트입니다.', '',
      'index.html · 순서와 디자인을 편집하는 타임라인',
      'assets/ · Kokoro 82M af_heart 미국식 영어 단어와 예문 MP3',
      'captions.srt · 단어, 뜻, 영어 예문, 3초 뒤 한국어 번역 자막', '',
      '이 폴더에서 HyperFrames CLI로 미리보고 렌더링합니다.', '',
      'npx hyperframes preview',
      'npx hyperframes render', '',
      'https://hyperframes.heygen.com/quickstart',
      'https://huggingface.co/hexgrad/Kokoro-82M',
    ].join('\n');
    const archive = zip([
      ['index.html', composition(stage, round, format, scenes)],
      ['captions.srt', makeCaptions(scenes)],
      ['README.txt', readme],
      ...scenes.flatMap(scene => scene.clips.map(clip =>
        [clip.path, Uint8Array.from(atob(clip.base64), byte => byte.charCodeAt(0))])),
    ]);
    const url = URL.createObjectURL(archive);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${base}.zip`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }

  window.RALLY_VIDEO = { download };
})();
