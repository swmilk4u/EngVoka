// Supabase Google 로그인과 학습 기록 동기화.
// 설정이 비어 있거나 Supabase 라이브러리를 못 불러오면 enabled = false로 두고 앱은 기기 저장만 쓴다.
(() => {
  'use strict';

  const config = window.RALLY_SUPABASE || {};
  const library = window.supabase;
  const enabled = Boolean(config.url && config.anonKey && library?.createClient);
  const client = enabled ? library.createClient(config.url, config.anonKey) : null;
  const pushDelay = 1500;
  let user = null;
  let pending = null;
  let timer = null;

  async function start(onUser) {
    if (!enabled) return;
    client.auth.onAuthStateChange((event, session) => {
      const next = session?.user || null;
      if (next?.id === user?.id) return;
      user = next;
      // 콜백 안에서 Supabase를 다시 부르면 막힐 수 있어 다음 틱으로 넘긴다.
      setTimeout(() => onUser(user), 0);
    });
  }

  function signIn() {
    const redirectTo = location.origin + location.pathname;
    return client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
  }

  async function signOut() {
    await flush();
    await client.auth.signOut();
  }

  async function pull() {
    const { data, error } = await client.from('progress').select('data').eq('user_id', user.id).maybeSingle();
    if (error) throw error;
    return data?.data || null;
  }

  async function write(snapshot) {
    const { error } = await client.from('progress')
      .upsert({ user_id: user.id, data: snapshot, updated_at: new Date().toISOString() });
    if (error) throw error;
  }

  function push(snapshot) {
    if (!user) return;
    pending = snapshot;
    clearTimeout(timer);
    timer = setTimeout(() => flush().catch(error => {
      console.warn('sync push failed', error);
      window.dispatchEvent(new Event('rally-sync-error'));
    }), pushDelay);
  }

  async function flush() {
    clearTimeout(timer);
    if (!user || !pending) return;
    const snapshot = pending;
    pending = null;
    try {
      await write(snapshot);
    } catch (error) {
      pending ||= snapshot;
      throw error;
    }
  }

  window.RALLY_SYNC = { enabled, start, signIn, signOut, pull, push, flush, get user() { return user; } };
})();
