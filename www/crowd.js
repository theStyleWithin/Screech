'use strict';
/* The audience: a procedurally generated room of yes men. Pure functions, no page, no network.
   Every one of them agrees with you. None of them exist. */
const Crowd = (() => {
  function hash32(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(...keys) {
    let a = hash32(keys.join('|'));
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const pick = (r, list) => list[Math.floor(r() * list.length)];

  const HEAD = ['Yes', 'Totally', 'Agree', 'So', 'Real', 'Based', 'Nod', 'Loyal', 'Mega', 'True', 'Certified', 'Big'];
  const TAIL = ['Man', 'Gary', 'Andy', 'Fan', 'Enjoyer', 'Nodder', 'Believer', 'Stan', 'Susan', 'Greg', 'Head', 'Disciple'];
  const COLORS = ['#ffb020', '#4ade80', '#60a5fa', '#f472b6', '#c084fc', '#f87171', '#2dd4bf', '#facc15'];
  function viewer(seed, i) {
    const r = rng(seed, 'viewer', i);
    return { name: pick(r, HEAD) + pick(r, TAIL) + Math.floor(r() * 990 + 10), color: pick(r, COLORS), sub: r() < 0.4 };
  }

  const IDLE = [
    'W stream', 'say it louder', 'I was just thinking this', 'finally someone said it', 'YES', 'no notes', 'you are so right', 'keep going',
    'I agree with whatever is next', 'clip that', 'this changed me', 'preach', 'I have never disagreed with you', 'mom come look',
    'taking notes', 'my favorite part was all of it', 'nodding so hard rn', 'you deserve to be heard', 'first time here, you are correct',
    'I quit my job to agree full time', 'who could argue', 'literally no one could argue (there is no one)', 'hard agree', 'brave',
  ];
  const ECHO = [
    w => `so true about ${w}`, w => `FINALLY someone talks about ${w}`, w => `I have always said this about ${w}`,
    w => `${w}!!! exactly`, w => `changed my whole view on ${w} (to yours)`, w => `${w} discourse is over. you won`,
    w => `I didn't care about ${w} until now. now it's all I care about`,
  ];
  const LOUD = ['THE LUNGS', 'SCREECH IT', 'MY EARS. THANK YOU', 'LOUDER = TRUER', 'the neighbors need to hear this', 'AAAAAAAA (agreeing)', 'volume is evidence'];

  const STOP = new Set('about after again also because been being could does doing dont from have here just like more much only really should some than that their them then there these they thing think this those very want what when where which while will with would your youre'.split(' '));
  function keywords(text) {
    return [...new Set((String(text).toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) || []).filter(w => !STOP.has(w)))];
  }

  // kind: 'idle' | 'echo' (needs text) | 'loud'
  function message(seed, n, kind = 'idle', text = '') {
    const r = rng(seed, 'msg', n);
    const who = viewer(seed, Math.floor(r() * 60));
    const words = keywords(text);
    let line;
    if (kind === 'loud') line = pick(r, LOUD);
    else if (kind === 'echo' && words.length) line = pick(r, ECHO)(pick(r, words));
    else line = pick(r, IDLE);
    return { who, line };
  }

  // The number on screen. It only ever goes up, because going down would be disagreeing.
  function viewers(seed, seconds, takes, peak) {
    const base = 40 + (hash32(seed) % 400);
    return Math.floor(base + seconds * 7 + takes * 311 + Math.max(0, peak) * 23);
  }

  const HANDLE = /^\w{1,20}$/;
  const clock = s => [Math.floor(s / 3600), Math.floor(s / 60) % 60, Math.floor(s) % 60].map((n, i) => (i ? String(n).padStart(2, '0') : n)).join(':');

  return { hash32, rng, pick, viewer, message, viewers, keywords, clock, HANDLE };
})();
if (typeof module !== 'undefined') module.exports = Crowd;
