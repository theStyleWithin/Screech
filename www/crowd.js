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
    const name = pick(r, HEAD) + pick(r, TAIL) + Math.floor(r() * 990 + 10), color = pick(r, COLORS), b = r();
    return { i, name, color, badge: b < 0.05 ? 'mod' : b < 0.12 ? 'vip' : b < 0.4 ? 'sub' : '' };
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

  const STOP = new Set('about after again also because been being could does doing dont from have here just like more much only really should some than that their them then there these they thing think this those very want what when where which while will with would your youre belongs belong make makes made going need needs know knows really better best good even ever never always'.split(' '));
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

  // How many lines land in a given second: a slow wave, plus a five-second pile-on now and then.
  function linesAt(seed, sec) {
    const r = rng(seed, 'sec', sec);
    const minute = rng(seed, 'burst', Math.floor(sec / 30));
    const start = Math.floor(minute() * 25), inBurst = minute() < 0.5 && sec % 30 >= start && sec % 30 < start + 5;
    const rate = 0.8 + 0.4 * Math.sin(sec / 9 + (hash32(seed) % 6)) + (inBurst ? 2 : 0);
    return Math.floor(rate) + (r() < rate % 1 ? 1 : 0);
  }

  const emote = r => (r() < 0.3 ? ' ' + pick(r, ['🦉', '🔥', '👏', '💯', '🙌']) : '');

  // One or two yes men answer something you said, each after a short wait. They agree with all of it.
  const REPLIES = [
    [/\b(hi|hello|hey|yo)\b/i, ['hi!! you are right about hi', 'hello, great opening', 'hey! agreed']],
    [/\b(bye|goodnight|gtg|leaving)\b/i, ['leaving is the correct choice', 'yes go. also yes stay', 'best goodbye I ever heard']],
    [/\b(wrong|bad|boring|stupid|hate|awful|worst)\b/i, ['so true, it is the worst', 'finally someone brave enough to hate it', 'I hate it too, starting now']],
    [/\?\s*$/, ['yes', 'great question. the answer is whatever you think', 'you already know, and you are right']],
    [/\b(love|great|best|good|amazing)\b/i, ['I love it more because you said so', 'the best. confirmed', 'you have perfect taste']],
    [/./, ['exactly this', 'been saying it (since you said it)', 'you get it', 'no notes', 'I could not disagree if I tried. I did not try']],
  ];
  function replies(seed, n, user, text) {
    const r = rng(seed, 'reply', n, text);
    const lines = REPLIES.find(([re]) => re.test(text))[1];
    let delay = 900 + Math.floor(r() * 1800);
    return Array.from({ length: r() < 0.5 ? 2 : 1 }, () => {
      const out = { delay, who: viewer(seed, Math.floor(r() * 60)), line: `@${user} ${pick(r, lines)}${emote(r)}` };
      delay += 1200 + Math.floor(r() * 2000);
      return out;
    });
  }

  // A yes man's channel. Nothing has ever happened on it.
  function profile(seed, i) {
    const r = rng(seed, 'profile', i);
    return {
      ...viewer(seed, i),
      followers: Math.floor(r() * 3),
      bio: pick(r, ['Professional agreer.', 'I have no opinions until you do.', 'Here to nod.', 'Yes.', 'Ask me anything. I will ask what you think first.', 'Formerly undecided.']),
      never: pick(r, ['Too busy agreeing.', 'Waiting to hear what you think about streaming.', 'Has nothing to say until you say it.', 'Camera is facing the wall, respectfully.']),
    };
  }

  // The yes men who are "live". Every one of them is streaming about how right you are.
  const SHOWS = [
    ['Agreeing with {you}, 24 hours', 'Just Nodding'], ['Waiting for {you} to have a take', 'Just Waiting'], ['Reacting to {you} (no footage)', 'Reactions'],
    ['{you} was right: a deep dive', 'Explaining the Plot'], ['ASMR: quiet, supportive yes', 'ASMR'], ['Practising my nod for {you}', 'Fitness'],
    ['Ranking every {you} take: all first', 'Tier Lists'], ['Cooking whatever {you} likes', 'Cooking (Quietly)'],
  ];
  const LIVE_FROM = 100;       // yes men from this number up are the ones with a stream
  function liveChannels(seed, user, n = 6) {
    const r = rng(seed, 'live'), shows = SHOWS.slice();
    return Array.from({ length: Math.min(n, SHOWS.length) }, (_, k) => {
      const [title, category] = shows.splice(Math.floor(r() * shows.length), 1)[0];
      return { ...viewer(seed, LIVE_FROM + k), title: title.replace('{you}', user), category, watching: 1 + Math.floor(r() * 4) };
    });
  }
  const HOST = ['I have no thoughts until {you} does.', 'Chat, what does {you} think? That.', 'Welcome in. We agree here.', 'Great point, whoever {you} is going to make it.', 'I will now nod for ten minutes.', 'Do not tip me. Tip {you}.'];
  const hostLine = (seed, n, user) => pick(rng(seed, 'host', n), HOST).split('{you}').join(user);

  // The number on screen. It only ever goes up, because going down would be disagreeing.
  function viewers(seed, seconds, takes, peak) {
    const base = 40 + (hash32(seed) % 400);
    return Math.floor(base + seconds * 7 + takes * 311 + Math.max(0, peak) * 23);
  }

  const HANDLE = /^\w{1,20}$/;
  const clock = s => [Math.floor(s / 3600), Math.floor(s / 60) % 60, Math.floor(s) % 60].map((n, i) => (i ? String(n).padStart(2, '0') : n)).join(':');

  return { hash32, rng, pick, linesAt, replies, profile, liveChannels, hostLine, LIVE_FROM, viewer, message, viewers, keywords, clock, HANDLE };
})();
if (typeof module !== 'undefined') module.exports = Crowd;
