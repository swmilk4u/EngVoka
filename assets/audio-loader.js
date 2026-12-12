(() => {
  const loaded = new Map();
  const pending = new Map();
  const meanings = new Map();
  const meaningPending = new Map();
  const folder = new URL('voice/', document.currentScript.src);

  function preload(stage) {
    if (loaded.has(stage)) return Promise.resolve(loaded.get(stage));
    if (pending.has(stage)) return pending.get(stage);
    const request = new Promise((resolve, reject) => {
      const file = document.createElement('script');
      file.src = new URL('stage-' + String(stage).padStart(2, '0') + '.js', folder);
      const finish = () => {
        file.remove();
        pending.delete(stage);
        const entries = loaded.get(stage);
        if (entries) resolve(entries);
        else reject(new Error('발음 파일을 불러올 수 없어요. assets 폴더를 확인해 주세요.'));
      };
      file.addEventListener('load', finish, { once: true });
      file.addEventListener('error', finish, { once: true });
      document.head.append(file);
    });
    pending.set(stage, request);
    return request;
  }

  // 한글 뜻 소리: assets/voice/ko-NN.js, 원래 단어의 audioId가 키.
  function preloadMeaning(bank) {
    if (meanings.has(bank)) return Promise.resolve(meanings.get(bank));
    if (meaningPending.has(bank)) return meaningPending.get(bank);
    const request = new Promise((resolve, reject) => {
      const file = document.createElement('script');
      file.src = new URL('ko-' + String(bank).padStart(2, '0') + '.js', folder);
      const finish = () => {
        file.remove();
        meaningPending.delete(bank);
        const entries = meanings.get(bank);
        if (entries) resolve(entries);
        else reject(new Error('뜻 음성 파일을 불러올 수 없어요.'));
      };
      file.addEventListener('load', finish, { once: true });
      file.addEventListener('error', finish, { once: true });
      document.head.append(file);
    });
    meaningPending.set(bank, request);
    return request;
  }

  async function get(id, kind = 'word') {
    const stage = Number(id.split('-')[0]);
    if (kind === 'meaning') {
      const clip = (await preloadMeaning(stage))[id];
      if (!clip) throw new Error('이 뜻 음성을 찾을 수 없어요.');
      return { base64: clip[0], duration: clip[1] };
    }
    const entries = await preload(stage);
    const pair = entries[id]?.[kind === 'example' ? 1 : 0];
    if (!pair) throw new Error('이 발음 파일을 찾을 수 없어요.');
    return { base64: pair[0], duration: pair[1] };
  }

  window.RALLY_PRONUNCIATION = {
    preload,
    get,
    register(stage, entries) { loaded.set(stage, entries); },
    registerMeaning(bank, entries) { meanings.set(bank, entries); },
  };
})();
