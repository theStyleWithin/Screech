'use strict';
/* Screech: a fake livestreaming app. Nothing is sent, recorded or uploaded. */
(() => {
  const app = document.getElementById('app');
  const toastBox = document.getElementById('toast');
  const CATEGORIES = ['Just Yelling', 'Hot Takes', 'Unsolicited Advice', 'Explaining the Plot', 'Ranked Complaining', 'Cooking (Loudly)'];

  function h(tag, attrs = {}, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
    }
    el.append(...kids.flat().filter(k => k !== false && k != null));
    return el;
  }

  /* ---------- storage (this device only) ---------- */
  const KEY = 'screech.v1';
  let data = { accounts: [], current: null };
  try { data = JSON.parse(localStorage.getItem(KEY)) || data; } catch { /* blocked or damaged: start empty */ }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); }
    catch { toast('Could not save. This browser is blocking storage.'); }
  }
  const me = () => data.accounts.find(a => a.id === data.current) || null;

  let toastTimer;
  function toast(text) {
    toastBox.textContent = text;
    toastBox.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastBox.classList.remove('show'), 3200);
  }

  let live = null;      // the running stream, or null
  let view = 'home';
  const go = v => { view = v; render(); };

  /* ---------- account ---------- */
  function authView() {
    const name = h('input', { maxlength: 20, required: true, autocomplete: 'username', autocapitalize: 'none' });
    const err = h('p', { class: 'err' });
    const submit = e => {
      e.preventDefault();
      const handle = name.value.trim();
      if (!Crowd.HANDLE.test(handle)) return void (err.textContent = '1 to 20 letters, numbers or underscores. Screech the rest.');
      if (data.accounts.some(a => a.handle.toLowerCase() === handle.toLowerCase())) return void (err.textContent = 'You already took that name. Great taste.');
      const id = String(Date.now());
      data.accounts.push({ id, handle, streams: [] });
      data.current = id;
      save();
      go('home');
    };
    return h('main', { class: 'auth' },
      h('div', { class: 'owl' }, '🦉'), h('h1', {}, 'Screech'),
      h('p', { class: 'muted' }, 'Go live. Be heard. By no one.'),
      data.accounts.map(a => h('button', { class: 'btn', onclick: () => { data.current = a.id; save(); go('home'); } }, `Continue as ${a.handle}`)),
      h('form', { onsubmit: submit }, h('label', {}, 'Pick a streamer name', name), err, h('button', { class: 'btn primary' }, 'Create local account')),
      h('p', { class: 'fine' }, 'No email. No server. No viewers. Your account is a few lines on this device.'));
  }

  /* ---------- home ---------- */
  function homeView(acct) {
    const title = h('input', { maxlength: 80, placeholder: 'why I am right about everything' });
    const category = h('select', {}, CATEGORIES.map(c => h('option', {}, c)));
    const cam = h('input', { type: 'checkbox' });
    const mic = h('input', { type: 'checkbox' });
    const submit = e => {
      e.preventDefault();
      goLive(acct, title.value.trim() || 'untitled (still correct)', category.value, cam.checked, mic.checked);
    };
    return h('main', { class: 'home' },
      h('section', { class: 'card' }, h('h2', {}, 'Start screeching'),
        h('form', { onsubmit: submit },
          h('label', {}, 'Stream title', title), h('label', {}, 'Category', category),
          h('label', { class: 'check' }, cam, 'Use my camera (shown only to you)'),
          h('label', { class: 'check' }, mic, 'Use my mic to measure how loud you are'),
          h('button', { class: 'btn primary big' }, '● GO LIVE'))),
      h('section', { class: 'card' }, h('h2', {}, 'Channels live now'),
        h('p', {}, 'None. Nobody else is here. This is your moment. It is always your moment.')),
      h('section', { class: 'card' }, h('h2', {}, 'Past broadcasts'),
        pastList(acct.streams, 'You have never been live. The world has waited long enough, and also not at all.'),
        h('p', { class: 'fine' }, 'Video is never saved. Nobody asked for a replay.')));
  }

  /* ---------- channel pages ---------- */
  const BANNERS = ['#ffb020', '#c084fc', '#2dd4bf', '#f87171', '#60a5fa', '#4ade80'];
  const AVATARS = ['🦉', '🐐', '🦆', '🐸', '🦀', '👑'];
  const pastList = (streams, empty) => streams.length
    ? h('ul', {}, streams.map(s => h('li', {}, h('b', {}, s.title), h('span', { class: 'muted' }, ` ${s.category} · ${Crowd.clock(s.seconds)} · ${s.viewers.toLocaleString()} "viewers" · heard by 0`))))
    : h('p', {}, empty);
  const channelTop = (name, color, face, followers, tag) => [
    h('div', { class: 'banner', style: `background:${color}` }, h('span', { class: 'face' }, face)),
    h('h2', {}, name, ' ', h('span', { class: 'tag' }, 'OFFLINE')),
    h('p', { class: 'muted' }, `${followers} follower${followers === 1 ? '' : 's'}${tag ? ' · ' + tag : ''}`),
  ];

  function channelView(acct) {
    const bio = h('textarea', { maxlength: 200, rows: 3, placeholder: 'Tell nobody about yourself.' });
    bio.value = acct.bio || '';
    const banner = h('select', {}, BANNERS.map((c, i) => h('option', { value: c, selected: c === acct.banner }, ['Owl amber', 'Loud purple', 'Teal', 'Red', 'Blue', 'Green'][i])));
    const face = h('select', {}, AVATARS.map(a => h('option', { selected: a === acct.face }, a)));
    const submit = e => {
      e.preventDefault();
      Object.assign(acct, { bio: bio.value.trim(), banner: banner.value, face: face.value });
      save();
      render();
      toast('Channel updated. Nobody was notified.');
    };
    return h('main', { class: 'home' },
      h('section', { class: 'card' },
        channelTop(acct.handle, acct.banner || BANNERS[0], acct.face || AVATARS[0], 0),
        h('p', {}, acct.bio || 'No bio. The mystery is wasted on an empty room.')),
      h('section', { class: 'card' }, h('h2', {}, 'Past broadcasts'), pastList(acct.streams, 'Nothing yet. A perfect record.')),
      h('section', { class: 'card' }, h('h2', {}, 'Edit channel'),
        h('form', { onsubmit: submit }, h('label', {}, 'Bio', bio), h('label', {}, 'Banner', banner), h('label', {}, 'Picture', face), h('button', { class: 'btn primary' }, 'Save'))));
  }

  // A yes man's channel opens over the page, so a running stream carries on underneath.
  function visit(seed, i) {
    const p = Crowd.profile(seed, i);
    const box = h('dialog', { onclose: () => box.remove() },
      channelTop(p.name, p.color, p.name[0], p.followers, 'Procedurally generated'),
      h('p', {}, p.bio),
      h('p', { class: 'muted' }, `Has never streamed. ${p.never}`),
      h('div', { class: 'row' },
        h('button', { class: 'btn primary', onclick: () => toast(`Followed. ${p.name} agrees with your decision.`) }, 'Follow'),
        h('button', { class: 'btn', onclick: () => box.close() }, 'Close')));
    document.body.append(box);
    box.showModal();
  }

  /* ---------- live ---------- */
  async function goLive(acct, title, category, wantCam, wantMic) {
    const s = live = { acct, title, category, seed: `${acct.id}.${Date.now()}`, started: Date.now(), n: 0, takes: 0, peak: 0, yes: 0, nods: 0, level: 0, media: null, audio: null, timers: [], lastLoud: 0 };
    view = 'live';
    render();
    if (!wantCam && !wantMic) return;
    try {
      const media = await navigator.mediaDevices.getUserMedia({ video: wantCam, audio: wantMic });
      if (live !== s) return media.getTracks().forEach(t => t.stop());   // ended while the permission prompt was open
      s.media = media;
      if (wantCam) { s.ui.video.srcObject = media; s.ui.video.hidden = false; s.ui.owl.hidden = true; }
      if (wantMic) listen(s);
    } catch {
      toast('No camera or mic. The yes men will imagine you. They say you look great.');
    }
  }

  function listen(s) {
    s.audio = new AudioContext();
    const analyser = s.audio.createAnalyser();
    s.audio.createMediaStreamSource(s.media).connect(analyser);
    const buf = new Uint8Array(analyser.fftSize);
    s.ui.meter.hidden = false;
    s.timers.push(setInterval(() => {
      analyser.getByteTimeDomainData(buf);
      const rms = Math.sqrt(buf.reduce((sum, v) => sum + ((v - 128) / 128) ** 2, 0) / buf.length);
      s.level = Math.min(100, Math.round(rms * 260));
      s.peak = Math.max(s.peak, s.level);
      s.ui.fill.style.width = s.level + '%';
      if (s.level > 55 && Date.now() - s.lastLoud > 1500) { s.lastLoud = Date.now(); say('loud'); say('loud'); }
    }, 100));
  }

  // Stays on the newest line unless you have scrolled up to read.
  function addLine(node) {
    const { log, jump } = live.ui;
    const following = log.scrollHeight - log.scrollTop - log.clientHeight < 40;
    log.append(node);
    while (log.children.length > 80) log.firstChild.remove();
    if (following) log.scrollTop = log.scrollHeight;
    else jump.hidden = false;
  }
  const chatter = (who, line, mention) => {
    live.yes++;
    const seed = live.seed;
    addLine(h('p', { class: mention && 'mention' },
      who.badge && h('span', { class: `badge ${who.badge}` }, who.badge),
      h('button', { class: 'name', style: `color:${who.color}`, onclick: () => visit(seed, who.i) }, who.name), ': ', line));
  };
  function say(kind, text) {
    const { who, line } = Crowd.message(live.seed, live.n++, kind, text);
    chatter(who, line);
  }
  const notice = text => addLine(h('p', { class: 'notice' }, text));

  function tick(s) {
    const seconds = (Date.now() - s.started) / 1000;
    s.ui.count.textContent = Crowd.viewers(s.seed, seconds, s.takes, s.peak).toLocaleString();
    s.ui.time.textContent = Crowd.clock(seconds);
    const r = Crowd.rng(s.seed, 'tick', Math.floor(seconds));
    const sec = Math.floor(seconds), lines = Crowd.linesAt(s.seed, sec);
    for (let k = 0; k < lines; k++) setTimeout(() => { if (live === s) say('idle'); }, k * (900 / lines));
    if (sec % 13 === 6) notice(`${Crowd.viewer(s.seed, Math.floor(r() * 60)).name} joined to agree`);
    if (seconds > 8 && r() < 0.07) {
      const who = Crowd.viewer(s.seed, Math.floor(r() * 60)).name, amount = 5 * (1 + Math.floor(r() * 20));
      s.nods += amount;
      notice(`🎉 ${who} tipped ${amount} Nods: "${Crowd.pick(r, ['for your courage', 'no reason, you are just right', 'please keep talking', 'buy yourself a bigger opinion'])}"`);
    }
  }

  function liveView(s) {
    const ui = s.ui = {
      video: h('video', { autoplay: true, playsinline: true, hidden: true }),
      owl: h('div', { class: 'owl huge' }, '🦉'),
      fill: h('div', { class: 'fill' }),
      count: h('b', {}, '0'),
      time: h('span', {}, '0:00:00'),
      log: h('div', { class: 'log', role: 'log', onscroll: () => { if (ui.log.scrollHeight - ui.log.scrollTop - ui.log.clientHeight < 40) ui.jump.hidden = true; } }),
      jump: h('button', { class: 'btn jump', hidden: true, onclick: () => { ui.log.scrollTop = ui.log.scrollHeight; ui.jump.hidden = true; } }, 'More agreement below ↓'),
    };
    ui.video.muted = true;
    ui.meter = h('div', { class: 'meter', hidden: true, title: 'Screech-o-meter' }, ui.fill);
    const input = h('input', { maxlength: 200, placeholder: 'Type your take. They will love it.', 'aria-label': 'Your take' });
    const send = e => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      input.value = '';
      s.takes++;
      addLine(h('p', { class: 'mine' }, h('b', {}, s.acct.handle), ': ', text));
      const loud = text.length > 3 && /\p{Lu}/u.test(text) && text === text.toUpperCase();
      if (loud) s.peak = Math.max(s.peak, 80);
      [300, 1400].forEach((ms, i) => setTimeout(() => { if (live === s) say(loud && i ? 'loud' : 'echo', text); }, ms));
      Crowd.replies(s.seed, s.takes, s.acct.handle, text).forEach(a => setTimeout(() => { if (live === s) chatter(a.who, a.line, true); }, a.delay));
    };
    const poll = () => notice(`📊 POLL: "Is ${s.acct.handle} right?"  Yes 71% · Very yes 29% · No (option removed)`);
    const criticism = () => { notice('You asked for honest criticism.'); addLine(h('p', {}, h('b', {}, Crowd.viewer(s.seed, 1).name), ': asking for criticism is so brave. flawless. 10/10')); };
    const ban = () => notice(`🔨 You banned ${Crowd.viewer(s.seed, Math.floor(Math.random() * 60)).name}. Their last words: "great call, I deserved it"`);
    const clip = () => toast('Clipped. The clip has been sent nowhere.');
    setTimeout(() => { notice(`You are live. Actual people watching: 0.`); say('idle'); }, 0);
    s.timers.push(setInterval(() => tick(s), 1000));
    return h('main', { class: 'live' },
      h('section', { class: 'stage' },
        h('div', { class: 'screen' }, ui.video, ui.owl, h('span', { class: 'pill' }, 'LIVE'), ui.meter),
        h('h2', {}, s.title),
        h('p', { class: 'muted' }, `${s.acct.handle} · ${s.category}`),
        h('p', {}, '👁 ', ui.count, ' viewers* · ', ui.time),
        h('p', { class: 'fine' }, '*Real humans: 0'),
        h('div', { class: 'row' },
          h('button', { class: 'btn', onclick: poll }, 'Run a poll'),
          h('button', { class: 'btn', onclick: criticism }, 'Ask for criticism'),
          h('button', { class: 'btn', onclick: ban }, 'Ban someone'),
          h('button', { class: 'btn', onclick: clip }, 'Clip it'),
          h('button', { class: 'btn danger', onclick: endStream }, 'End stream'))),
      h('aside', { class: 'chat' }, h('h3', {}, 'Yes Man Chat'), ui.log, ui.jump,
        h('form', { onsubmit: send }, input, h('button', { class: 'btn primary' }, 'Screech')),
        h('p', { class: 'fine' }, 'Pretend chat: nobody here is real.')));
  }

  function endStream() {
    const s = live;
    live = null;
    document.querySelectorAll('dialog').forEach(d => d.remove());
    s.timers.forEach(clearInterval);
    if (s.media) s.media.getTracks().forEach(t => t.stop());
    if (s.audio) s.audio.close();
    const seconds = Math.floor((Date.now() - s.started) / 1000);
    const summary = { title: s.title, category: s.category, seconds, viewers: Crowd.viewers(s.seed, seconds, s.takes, s.peak), takes: s.takes, peak: s.peak, yes: s.yes, nods: s.nods };
    s.acct.streams = [summary, ...s.acct.streams].slice(0, 50);
    save();
    view = 'summary';
    app.replaceChildren(header(s.acct), h('main', { class: 'home' }, h('section', { class: 'card summary' },
      h('h2', {}, 'Stream over. What a performance.'),
      h('dl', {}, [['Time on air', Crowd.clock(seconds)], ['Takes delivered', summary.takes], ['Peak screech', summary.peak + ' / 100'], ['Agreements received', summary.yes], ['Nods earned (worth $0.00)', summary.nods], ['Minds changed', 0], ['People who heard you', 0]]
        .flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, String(v))])),
      h('button', { class: 'btn primary', onclick: () => go('home') }, 'Back to the void'))));
  }

  /* ---------- shell ---------- */
  function header(acct) {
    return h('header', {}, h('b', { class: 'brand' }, '🦉 Screech'), h('span', { class: 'muted' }, 'Followers: 0'),
      !live && h('nav', { class: 'row' }, [['home', 'Home'], ['channel', 'My channel']].map(([v, label]) =>
        h('button', { class: 'btn' + (view === v ? ' on' : ''), onclick: () => go(v) }, label))),
      !live && h('span', { class: 'right' },
        h('button', { class: 'btn', onclick: () => { data.current = null; save(); go('home'); } }, 'Switch account'),
        h('button', { class: 'btn', onclick: () => {
          if (!confirm(`Delete ${acct.handle} and all past broadcasts? Nobody will notice.`)) return;
          data.accounts = data.accounts.filter(a => a.id !== acct.id);
          data.current = null;
          save();
          go('home');
        } }, 'Delete account')));
  }
  function render() {
    const acct = me();
    if (!acct) return app.replaceChildren(authView());
    const body = view === 'live' && live ? liveView(live) : view === 'channel' ? channelView(acct) : homeView(acct);
    app.replaceChildren(header(acct), body);
  }
  render();
})();
