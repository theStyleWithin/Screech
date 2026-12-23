'use strict';
/* Account rules: hiding, PIN locks, and the file that export and eject write. No page, no network.
   An imported file is untrusted, so only known fields are copied out of it, each one checked. */
const AcctCore = (() => {
  const BANNERS = ['#ffb020', '#c084fc', '#2dd4bf', '#f87171', '#60a5fa', '#4ade80'];
  const AVATARS = ['🦉', '🐐', '🦆', '🐸', '🦀', '👑'];
  const HANDLE = /^\w{1,20}$/;
  const MAX_FILE = 1024 * 1024, MAX_STREAMS = 50;

  /* ---------- hidden accounts ---------- */
  const isLocked = a => !!(a && a.pin);
  const shown = list => list.filter(a => !a.hidden);
  const hidden = list => list.filter(a => a.hidden);
  // What the picker lists. If every account is hidden it lists them all, so nobody is locked out.
  const listed = list => (shown(list).length ? shown(list) : list);
  // A locked account is never hidden, and at least one other account must stay showing.
  const canHide = (list, a) => !a.hidden && !isLocked(a) && shown(list).some(x => x.id !== a.id);

  const taken = (list, handle, exceptId) => list.some(a => a.id !== exceptId && a.handle.toLowerCase() === handle.toLowerCase());
  const freeHandle = (list, handle) => {
    if (!taken(list, handle)) return handle;
    for (let n = 2; ; n++) { const h = handle.slice(0, 20 - String(n).length - 1) + '_' + n; if (!taken(list, h)) return h; }
  };

  /* ---------- the PIN gate: five wrong tries, then a 30 second wait ---------- */
  function gate(state, ok, now) {
    if (state.until > now) return { ok: false, wait: Math.ceil((state.until - now) / 1000) };
    if (ok) { state.fails = 0; state.until = 0; return { ok: true, wait: 0 }; }
    state.fails = (state.fails || 0) + 1;
    if (state.fails >= 5) { state.fails = 0; state.until = now + 30000; return { ok: false, wait: 30 }; }
    return { ok: false, wait: 0 };
  }

  /* ---------- export and import ---------- */
  const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
  const count = v => (Number.isFinite(v) && v >= 0 ? Math.min(Math.floor(v), 1e12) : 0);
  const stream = s => ({ title: text(s && s.title, 80), category: text(s && s.category, 40), seconds: count(s && s.seconds), viewers: count(s && s.viewers), takes: count(s && s.takes), peak: count(s && s.peak), yes: count(s && s.yes), nods: count(s && s.nods) });
  const profile = a => ({
    handle: a.handle, bio: text(a.bio, 200),
    banner: BANNERS.includes(a.banner) ? a.banner : BANNERS[0],
    face: AVATARS.includes(a.face) ? a.face : AVATARS[0],
    blurHidden: a.blurHidden === true,
    streams: (Array.isArray(a.streams) ? a.streams : []).slice(0, MAX_STREAMS).map(stream),
  });
  // The PIN and the hidden flag stay on the device: neither is written to the file.
  const buildExport = (acct, when = new Date()) => ({ app: 'screech', format: 1, exportedAt: when.toISOString(), account: profile(acct) });
  const fileName = (handle, when = new Date()) => `screech-${handle}-${when.toISOString().slice(0, 10)}.json`;
  function parseExport(raw) {
    const no = error => ({ ok: false, error });
    if (typeof raw !== 'string' || !raw.trim()) return no('That file is empty.');
    if (raw.length > MAX_FILE) return no('That file is too big.');
    let d;
    try { d = JSON.parse(raw); } catch { return no('That is not a Screech account file.'); }
    if (!d || d.app !== 'screech' || !d.account || typeof d.account !== 'object') return no('That is not a Screech account file.');
    if (d.format !== 1) return no('That file is from a newer version of Screech.');
    if (typeof d.account.handle !== 'string' || !HANDLE.test(d.account.handle)) return no('That file has no valid streamer name.');
    return { ok: true, account: profile(d.account), exportedAt: text(d.exportedAt, 40) };
  }

  return { BANNERS, AVATARS, HANDLE, MAX_FILE, isLocked, shown, hidden, listed, canHide, taken, freeHandle, gate, buildExport, fileName, parseExport };
})();
if (typeof module !== 'undefined') module.exports = AcctCore;
