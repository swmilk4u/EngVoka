"""Word Rally 발음 파일 만들기 (edge-tts + ffmpeg).

사용법 (저장소 루트에서, edge-tts가 설치된 Python으로):
  python tools/voice/build_voice.py en <bank>    영어 단어+예문 -> assets/voice/stage-NN.js
  python tools/voice/build_voice.py ko <bank>    한글 뜻       -> assets/voice/ko-NN.js
  python tools/voice/build_voice.py sample <dir> 목소리 비교용 샘플 MP3
"""
import asyncio
import base64
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parents[2]
VOICE_DIR = ROOT / 'assets' / 'voice'
EN_VOICE = 'en-US-JennyNeural'
KO_VOICE = 'en-US-AvaMultilingualNeural'
PARALLEL = 4
RETRIES = 3


def words_for(bank):
    out = subprocess.run(['node', str(ROOT / 'tools' / 'voice' / 'export_words.js'), str(bank)],
                         capture_output=True, text=True, encoding='utf-8', check=True).stdout
    return json.loads(out)


# 뜻의 ~ 자리는 '무엇'으로 읽는다(예: ~을 받을 권리가 있다 → 무엇을 받을 권리가 있다).
TILDE_RULES = [
    (r'~(하|해|않)', lambda m: '무엇을 ' + ('하지 않' if m.group(1) == '않' else m.group(1))),
    (r'~로 진출', '어디로 진출'), (r'~와', '무엇과'), (r'~으?로', '무엇으로'), (r'~부로', '언제부로'), (r'~때문', '무엇 때문'),
    (r'~라', '무엇이라'), (r'~', '무엇'),
]


def korean_text(text):
    for pattern, repl in TILDE_RULES:
        text = re.sub(pattern, repl, text)
    text = text.replace('(', ', ').replace(')', '')
    return re.sub(r'\s*,\s*', ', ', text).strip(' ,')


async def synth(text, voice, target):
    for attempt in range(RETRIES):
        try:
            await edge_tts.Communicate(text, voice).save(str(target))
            return
        except Exception:  # 네트워크 오류 등은 잠시 뒤 다시 시도
            if attempt == RETRIES - 1:
                raise
            await asyncio.sleep(2 * (attempt + 1))


def finish(raw, final):
    """앞뒤 무음을 자르고 24kHz 모노 80kbps MP3로 다시 저장한 뒤 (base64, 길이)를 돌려준다."""
    trim = ('silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,'
            'areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.1,areverse')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(raw), '-af', trim,
                    '-ar', '24000', '-ac', '1', '-b:a', '80k', str(final)], check=True)
    duration = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                                     '-of', 'csv=p=0', str(final)], capture_output=True, text=True,
                                    check=True).stdout.strip())
    return base64.b64encode(final.read_bytes()).decode('ascii'), round(duration, 2)


async def clip(text, voice, work, name, limit):
    async with limit:
        raw, final = work / f'{name}-raw.mp3', work / f'{name}.mp3'
        await synth(text, voice, raw)
        return await asyncio.to_thread(finish, raw, final)


async def build(kind, bank):
    words = words_for(bank)
    kept = {}
    if kind == 'ko' and '--tilde' in sys.argv:
        src = (VOICE_DIR / f'ko-{bank:02d}.js').read_text(encoding='utf-8')
        kept = json.loads(src[src.index('{'):src.rindex('}') + 1])
        all_words, words = words, [w for w in words if '~' in w['ko']]
        if not words:
            return
    if not words:
        sys.exit(f'묶음 {bank}에 단어가 없어요.')
    limit = asyncio.Semaphore(PARALLEL)
    failed, entries = [], {}
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)

        async def one(word):
            key = word['audioId']
            try:
                if kind == 'en':
                    pair = [await clip(word['en'], EN_VOICE, work, key + '-w', limit)]
                    if word['example']:
                        pair.append(await clip(word['example'], EN_VOICE, work, key + '-e', limit))
                    entries[key] = [list(p) for p in pair]
                else:
                    entries[key] = list(await clip(korean_text(word['ko']), KO_VOICE, work, key + '-k', limit))
            except Exception as error:
                failed.append(f'{key}: {error}')

        await asyncio.gather(*(one(word) for word in words))
    if kept:
        kept.update(entries)
        entries, words = kept, all_words
    ordered = {w['audioId']: entries[w['audioId']] for w in words if w['audioId'] in entries}
    if kind == 'en':
        target = VOICE_DIR / f'stage-{bank:02d}.js'
        body = f'window.RALLY_PRONUNCIATION.register({bank},{json.dumps(ordered, separators=(",", ":"))});\n'
    else:
        target = VOICE_DIR / f'ko-{bank:02d}.js'
        body = f'window.RALLY_PRONUNCIATION.registerMeaning({bank},{json.dumps(ordered, separators=(",", ":"))});\n'
    target.write_text(body, encoding='utf-8')
    print(f'{target.name}: {len(ordered)}/{len(words)}개')
    if failed:
        print('실패:', *failed, sep='\n  ')
        sys.exit(1)


async def sample(folder):
    out = Path(folder)
    out.mkdir(parents=True, exist_ok=True)
    tests = {'en': ['agenda', 'The main item on the agenda is the new budget.'],
             'ko': ['의제, 안건', '담당하다']}
    en_voices = ['en-US-JennyNeural', 'en-US-AriaNeural', 'en-US-AvaNeural', 'en-US-EmmaNeural',
                 'en-US-GuyNeural', 'en-US-AndrewNeural']
    ko_voices = ['ko-KR-SunHiNeural', 'ko-KR-InJoonNeural', 'ko-KR-HyunsuMultilingualNeural']
    for voice in en_voices + ko_voices:
        text = ' ... '.join(tests['ko' if voice.startswith('ko') else 'en'])
        await synth(text, voice, out / f'{voice}.mp3')
    print('샘플:', out)


if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'sample':
        asyncio.run(sample(sys.argv[2]))
    else:
        asyncio.run(build(mode, int(sys.argv[2])))
