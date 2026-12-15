/*
 * Unwrapped (the year is filled in from the visitor's date)
 * A year-in-review recap that starts wholesome and gets steadily creepier.
 *
 * Every number is randomly generated from a seed, so each visitor gets a
 * slightly different year. The seed lives in the URL (?seed=...), so a link
 * replays the same recap. Nothing is collected or sent anywhere: the
 * "personal" details at the end (local time, device type) are read in the
 * browser and never leave it.
 */
(() => {
  'use strict';

  /* ------------------------------------------------------------------ *
   * Seeded randomness
   * ------------------------------------------------------------------ */
  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeRandom(seedString) {
    const next = mulberry32(hashString(seedString));
    const r = {
      float: (min, max, decimals = 1) => +(min + next() * (max - min)).toFixed(decimals),
      int: (min, max) => Math.floor(min + next() * (max - min + 1)),
      pick: (arr) => arr[Math.floor(next() * arr.length)],
      shuffle: (arr) => {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
          const j = Math.floor(next() * (i + 1));
          [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
      },
      clock: (fromHour, toHour) => {
        // a random time between two hours (24h), e.g. clock(1, 4) -> "3:17 AM"
        const h = r.int(fromHour, toHour);
        const m = r.int(0, 59);
        const h12 = ((h + 11) % 12) + 1;
        return `${h12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
      },
    };
    return r;
  }

  function newSeed() {
    return Math.random().toString(36).slice(2, 10);
  }

  /* ------------------------------------------------------------------ *
   * Content
   * Each entry is a function (r) => slide. A slide is:
   *   { kicker, big?, title (trusted HTML), sub?, stat?: [label, value] }
   * `big` is either { n, decimals?, suffix? } (counts up) or { text, suffix? }.
   * Only numbers and strings from these lists go into `title`; the visitor's
   * name is escaped before use.
   * ------------------------------------------------------------------ */
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];
  const DISHES = ['the birria tacos', 'a suspiciously good gas-station sushi roll',
    'the truffle fries', 'a croissant the size of your head', 'the spicy vodka rigatoni',
    'a bowl of pho at 11 PM', 'the off-menu dumplings'];
  const GENRES = ['Cozy Indie Folk', 'Hyperpop', 'Yacht Rock Revival', 'Sad Autumn Acoustic',
    'Lo-fi Study Beats', 'Midwest Emo', 'Gremlin Jazz'];
  const ALPHA_WORDS = ['rizz', 'sigma', 'aura', 'skibidi', 'bussin', 'delulu'];
  const fmt = (n) => n.toLocaleString('en-US');
  const plural = (n, one, many) => `${fmt(n)} ${n === 1 ? one : many}`;

  // The year being recapped: the current one, or last year during January
  // (a recap of a year that just started would be empty).
  const TODAY = new Date();
  const RECAP_YEAR = TODAY.getMonth() === 0 ? TODAY.getFullYear() - 1 : TODAY.getFullYear();
  const DAYS_IN_YEAR = new Date(RECAP_YEAR, 1, 29).getMonth() === 1 ? 366 : 365;
  const BRAND = `Unwrapped ${RECAP_YEAR}`;

  // Tier 0: wholesome. The three the brief asked for are always included.
  const T0_FEATURED = [
    (r) => {
      const n = r.int(3, 9);
      return {
        kicker: 'Your people',
        big: { n },
        title: `You made <em>${n} new friends</em> this year.`,
        sub: r.pick(['Look at you, social butterfly.',
          'Your group chats have never been busier.',
          `That's ${n} more birthdays to remember!`]),
        stat: ['New friends', fmt(n)],
      };
    },
    (r) => {
      const n = r.int(2, 7);
      const month = r.pick(MONTHS);
      const dish = r.pick(DISHES);
      return {
        kicker: 'Your taste',
        big: { n },
        title: `You tried <em>${n} new restaurants</em> in ${month}.`,
        sub: `The standout? ${dish[0].toUpperCase()}${dish.slice(1)}.`,
        stat: [`New restaurants in ${month.slice(0, 3)}`, fmt(n)],
      };
    },
    (r) => {
      const pct = r.int(71, 98);
      return {
        kicker: 'Your screen time',
        big: { n: pct, suffix: '%' },
        title: 'Your movie taste exploded with fun, hip, <em>Generation Alpha</em> vibes.',
        sub: `${pct}% more ${r.pick(ALPHA_WORDS)} than last year. No cap.`,
        stat: ['Movie aura', `${pct}%`],
      };
    },
  ];
  const T0_POOL = [
    (r) => {
      const n = r.int(1100, 3400);
      return { kicker: 'Your joy', big: { n },
        title: `You laughed <em>${fmt(n)} times</em>.`,
        sub: 'That is a lot of joy. We loved hearing every one.' };
    },
    (r) => {
      const n = r.int(400, 1900);
      return { kicker: 'Your camera roll', big: { n },
        title: `You took <em>${fmt(n)} photos</em>.`,
        sub: `${r.int(18, 64)}% of them were of your food. Iconic.` };
    },
    (r) => {
      const n = r.int(380, 1150);
      return { kicker: 'Your adventures', big: { n, suffix: 'mi' },
        title: `You walked <em>${fmt(n)} miles</em>.`,
        sub: 'Your shoes would like a word.' };
    },
    (r) => {
      const mins = r.int(9000, 52000);
      return { kicker: 'Your soundtrack', big: { n: mins, suffix: 'min' },
        title: `Your top genre was <em>${r.pick(GENRES)}</em>.`,
        sub: 'Main character energy, all year long.' };
    },
    (r) => {
      const n = r.int(40, 130);
      const real = r.int(3, 14);
      return { kicker: 'Your texts', big: { n },
        title: `You texted <em>"on my way"</em> ${n} times.`,
        sub: `You were actually on your way ${real} of those times. We won't tell.` };
    },
  ];

  // Tier 1: slightly too specific.
  const T1_POOL = [
    (r) => {
      const h = r.float(5.1, 7.3, 1);
      return { kicker: 'Your habits', big: { n: h, decimals: 1, suffix: 'hrs' },
        title: `You slept an average of <em>${h} hours</em> a night.`,
        sub: 'We counted. Every night.', stat: ['Avg. sleep', `${h} hrs`] };
    },
    (r) => {
      const n = r.int(140, 610);
      return { kicker: 'Your habits', big: { n },
        title: `You opened the fridge <em>${n} times</em> without taking anything.`,
        sub: 'We hope you find what you are looking for.', stat: ['Empty fridge visits', fmt(n)] };
    },
    (r) => {
      const n = r.int(30, 90);
      const meant = r.int(0, 2);
      return { kicker: 'Your habits', big: { n },
        title: `You said <em>"we should hang out sometime"</em> ${n} times.`,
        sub: `You meant it ${meant === 0 ? 'zero times' : plural(meant, 'time', 'times')}.`,
        stat: ['Hangouts promised', fmt(n)] };
    },
    (r) => {
      const m = r.float(5.1, 6.8, 1);
      return { kicker: 'Your habits', big: { n: m, decimals: 1, suffix: 'M' },
        title: `You blinked <em>${m} million</em> times.`,
        sub: 'We noticed each one.', stat: ['Blinks', `${m}M`] };
    },
    (r) => {
      const n = r.int(12, 60);
      return { kicker: 'Your habits', big: { n },
        title: `You rehearsed <em>${n} conversations</em> in the mirror that never happened.`,
        sub: `The one in ${r.pick(MONTHS)} was very convincing.`, stat: ['Mirror rehearsals', fmt(n)] };
    },
    (r) => {
      const n = r.int(80, 340);
      return { kicker: 'Your habits', big: { n },
        title: `You hummed the same song <em>${n} times</em>.`,
        sub: 'Always slightly off-key. Always the same part.', stat: ['Songs hummed', fmt(n)] };
    },
    (r) => {
      const n = r.int(40, 160);
      return { kicker: 'Your habits', big: { n },
        title: `You fell asleep with the TV on <em>${n} nights</em>.`,
        sub: 'It kept you company. So did we.', stat: ['TV-on nights', fmt(n)] };
    },
  ];

  // Tier 2: unsettling. "Looked over your shoulder" is always included.
  const T2_FEATURED = (r) => {
    const n = r.int(18, 64);
    return { kicker: 'Your instincts', big: { n },
      title: `You looked over your shoulder <em>${n} times</em>.`,
      sub: 'Good instincts.', stat: ['Glances over shoulder', fmt(n)] };
  };
  const T2_POOL = [
    (r) => {
      const n = r.int(6, 19);
      return { kicker: 'Your instincts', big: { n },
        title: `You felt like someone was in the room <em>${n} times</em>.`,
        sub: `You were right ${n - r.int(1, 3)} of those times.` };
    },
    (r) => {
      const n = r.int(40, 120);
      return { kicker: 'Your nights', big: { n },
        title: `You double-checked the front door on <em>${n} nights</em>.`,
        sub: 'It was locked every time. That helps less than you would think.' };
    },
    (r) => {
      const t = r.clock(1, 4);
      const s = r.int(9, 48);
      return { kicker: 'Your nights', big: { text: t.split(' ')[0], suffix: t.split(' ')[1] },
        title: `On ${r.pick(MONTHS)} ${r.int(1, 28)}, you stood perfectly still for <em>${s} seconds</em>.`,
        sub: 'You were listening. So were we.' };
    },
    (r) => {
      const n = r.int(2, 9);
      return { kicker: 'Your nights', big: { n },
        title: `Someone said your name in an empty room <em>${plural(n, 'time', 'times')}</em>.`,
        sub: 'You told yourself it was the TV.' };
    },
    (r) => {
      const n = r.int(200, 900);
      return { kicker: 'Your reflection', big: { n },
        title: `You saw your reflection in a dark phone screen <em>${n} times</em>.`,
        sub: `In ${r.int(3, 11)} of them, yours was not the only face.` };
    },
  ];

  // Tier 3: creepy. "Watched every night" is always last in this tier.
  const T3_FEATURED = (r) => {
    const n = r.int(DAYS_IN_YEAR - 4, DAYS_IN_YEAR);
    return { kicker: 'Your watchers', big: { n, suffix: `/${DAYS_IN_YEAR}` },
      title: 'You were watched when you thought you were alone. <em>Once every night.</em>',
      sub: n === DAYS_IN_YEAR ? 'Perfect attendance.' : `The other ${DAYS_IN_YEAR - n} nights, you weren't alone either.`,
      stat: ['Nights watched', `${n}/${DAYS_IN_YEAR}`] };
  };
  const T3_POOL = [
    (r) => {
      const inches = r.int(2, 6);
      const n = r.int(9, 41);
      return { kicker: 'Your watchers', big: { n: inches, suffix: 'in' },
        title: `Your closet door was open <em>${inches} inches</em> wider than you left it.`,
        sub: `${n} times. You never noticed. We made sure.` };
    },
    (r) => {
      const n = r.int(11, 48);
      return { kicker: 'Your watchers', big: { n },
        title: `The footsteps behind you stopped when yours did. <em>${n} times.</em>`,
        sub: 'You walked faster. So did they.' };
    },
    (r) => {
      const m = r.float(6.2, 8.4, 1);
      return { kicker: 'Your watchers', big: { n: m, decimals: 1, suffix: 'M' },
        title: `We counted your breaths. <em>${m} million.</em>`,
        sub: 'We will keep counting.' };
    },
    (r) => {
      const t = r.clock(2, 4);
      return { kicker: 'Your watchers', big: { text: t.split(' ')[0], suffix: t.split(' ')[1] },
        title: 'Your favorite moment this year happened at <em>this exact time</em>.',
        sub: 'You were asleep. We stayed up.' };
    },
    (r) => {
      const n = r.int(212, 911);
      return { kicker: 'Your watchers', big: { n, suffix: 'hrs' },
        title: `Your top listener spent <em>${n} hours</em> listening to you.`,
        sub: 'They are not in your contacts.' };
    },
  ];

  function buildStory(seed) {
    const r = makeRandom(seed);
    const t0 = r.shuffle([...T0_FEATURED, ...r.shuffle(T0_POOL).slice(0, 1)])
      .map((f) => ({ ...f(r), tier: 0 }));
    const t1 = r.shuffle(T1_POOL).slice(0, 3).map((f) => ({ ...f(r), tier: 1 }));
    const t2 = r.shuffle([T2_FEATURED, ...r.shuffle(T2_POOL).slice(0, 2)])
      .map((f) => ({ ...f(r), tier: 2 }));
    const t3 = [...r.shuffle(T3_POOL).slice(0, 2), T3_FEATURED]
      .map((f) => ({ ...f(r), tier: 3, glitch: true }));

    // Comic relief: a sudden snap back to the cheerful look before the recap.
    const tacos = r.int(38, 412);
    const tacoSlide = {
      tier: 0,
      kicker: 'Anyway!',
      big: { n: tacos, suffix: '🌮' },
      title: `You ate <em>${tacos} tacos</em> this year.`,
      sub: `${r.pick(['You are so fun and cool!', 'You are SO fun and cool. Seriously.',
        'Wow. You are so fun and cool!'])} 🌮`,
      stat: ['Tacos eaten', `${fmt(tacos)} 🌮`],
    };

    // The rest of the finale is generated at render time, because it reads the clock.
    const finale = [
      { tier: 4, live: 'now' },
      { tier: 4, live: 'turn' },
      tacoSlide,
      { tier: 0, live: 'end' },
    ];

    const stats = [...t0, ...t1.slice(0, 1), ...t2, ...t3, tacoSlide]
      .filter((s) => s.stat).map((s) => s.stat);
    return { slides: [...t0, ...t1, ...t2, ...t3, ...finale], stats };
  }

  /* ------------------------------------------------------------------ *
   * Things the browser already knows (never sent anywhere)
   * ------------------------------------------------------------------ */
  function deviceName() {
    const ua = navigator.userAgent;
    if (/iPhone/.test(ua)) return 'iPhone';
    if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'iPad';
    if (/Android/.test(ua)) return /Mobile/.test(ua) ? 'Android phone' : 'Android tablet';
    if (/Macintosh/.test(ua)) return 'Mac';
    if (/Windows/.test(ua)) return 'Windows PC';
    if (/CrOS/.test(ua)) return 'Chromebook';
    if (/Linux/.test(ua)) return 'Linux machine';
    return 'screen';
  }

  function partOfDay(h) {
    if (h < 5) return 'very late at night';
    if (h < 12) return 'morning';
    if (h < 17) return 'afternoon';
    if (h < 21) return 'evening';
    return 'night';
  }

  /* ------------------------------------------------------------------ *
   * Rendering
   * ------------------------------------------------------------------ */
  const $ = (sel) => document.querySelector(sel);
  const card = $('#card');
  const intro = $('#intro');
  const story = $('#story');
  const slideEl = $('#slide');
  const progressEl = $('#progress');
  const tapPrev = $('#tap-prev');
  const tapNext = $('#tap-next');
  const toast = $('#toast');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const DURATIONS = [5500, 6500, 7000, 7500, 7500]; // ms per tier

  const state = {
    seed: '',
    name: '',
    slides: [],
    stats: [],
    index: 0,
    paused: false,
    startedAt: 0,
    countUp: 0,
  };

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    })[c]);
  }

  function setTier(tier) {
    card.dataset.tier = tier;
    document.body.dataset.tier = tier;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = tier >= 2 ? '#082d34' : '#12859B';
  }

  function resolveLive(s) {
    const now = new Date();
    const name = state.name ? escapeHtml(state.name) : '';
    const secs = Math.round((Date.now() - state.startedAt) / 1000);

    if (s.live === 'now') {
      const time = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
      const [clock, ampm] = time.split(' ');
      const day = now.toLocaleDateString('en-US', { weekday: 'long' });
      return {
        tier: 4, kicker: 'Right now',
        big: { text: clock, suffix: ampm },
        title: `It's ${day} ${partOfDay(now.getHours())}. You're reading this on your <em>${deviceName()}</em>.`,
        sub: `You've been here ${plural(secs, 'second', 'seconds')}. You haven't looked behind you once.`,
      };
    }
    if (s.live === 'turn') {
      return {
        tier: 4, kicker: name || 'Hey',
        title: "Don't turn around.", glitch: true,
        sub: 'Not yet.',
      };
    }
    return {
      tier: 0, kicker: `${BRAND} 🎉`, end: true,
      title: `What a year${name ? `, ${name}` : ''}!`,
      sub: 'Thanks for spending it with us. Same time next year? 🌮',
    };
  }

  function renderProgress(duration) {
    progressEl.style.setProperty('--dur', `${duration}ms`);
    progressEl.replaceChildren(...state.slides.map((_, i) => {
      const seg = document.createElement('div');
      seg.className = 'seg' + (i < state.index ? ' done' : '') + (i === state.index ? ' active' : '');
      const fill = document.createElement('i');
      seg.appendChild(fill);
      if (i === state.index && duration > 0) {
        fill.addEventListener('animationend', next, { once: true });
      }
      return seg;
    }));
  }

  function bigHtml(big) {
    if (!big) return '';
    const suffix = big.suffix ? `<small>${big.suffix}</small>` : '';
    if ('text' in big) return `<p class="big">${big.text}${suffix}</p>`;
    const start = reduceMotion ? big.n : 0;
    return `<p class="big"><span data-count="${big.n}" data-dec="${big.decimals || 0}">${formatCount(start, big.decimals || 0)}</span>${suffix}</p>`;
  }

  function formatCount(n, dec) {
    return n.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  }

  function runCountUp() {
    cancelAnimationFrame(state.countUp);
    const el = slideEl.querySelector('[data-count]');
    if (!el || reduceMotion) return;
    const target = +el.dataset.count;
    const dec = +el.dataset.dec;
    const start = performance.now();
    const dur = 1300;
    const step = (t) => {
      const p = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = formatCount(dec ? +(target * eased).toFixed(dec) : Math.round(target * eased), dec);
      if (p < 1) state.countUp = requestAnimationFrame(step);
    };
    state.countUp = requestAnimationFrame(step);
  }

  function render() {
    const raw = state.slides[state.index];
    const s = raw.live ? resolveLive(raw) : raw;
    setTier(s.tier);

    const plainTitle = s.title.replace(/<[^>]+>/g, '');
    const titleAttrs = s.glitch && !reduceMotion
      ? ` class="glitch" data-text="${escapeHtml(plainTitle)}"` : '';

    let extra = '';
    if (s.end) {
      const rows = state.stats.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
      const secs = Math.round((Date.now() - state.startedAt) / 1000);
      extra = `<dl class="summary">${rows}<div><dt>Seconds you spent here</dt><dd>${fmt(secs)}</dd></div></dl>
        <div class="actions">
          <button class="btn primary" type="button" data-action="again">Unwrap again</button>
          <button class="btn ghost" type="button" data-action="copy">Copy my link</button>
        </div>`;
    }

    slideEl.innerHTML = `
      <p class="kicker">${s.kicker}</p>
      ${bigHtml(s.big)}
      <h2${titleAttrs}>${s.title}</h2>
      ${s.sub ? `<p class="sub">${s.sub}</p>` : ''}
      ${extra}`;

    const isLast = state.index === state.slides.length - 1;
    tapNext.hidden = isLast;
    renderProgress(isLast ? 0 : DURATIONS[s.tier]);
    if (isLast) progressEl.lastElementChild.classList.add('done');
    runCountUp();

    document.title = s.tier >= 3 ? `${BRAND} 👁` : BRAND;
  }

  function go(i) {
    state.index = Math.max(0, Math.min(state.slides.length - 1, i));
    setPaused(false);
    render();
  }
  function next() { if (state.index < state.slides.length - 1) go(state.index + 1); }
  function prev() { go(state.index - 1); }

  function setPaused(p) {
    state.paused = p;
    story.classList.toggle('paused', p);
  }

  function start(seed) {
    state.seed = seed;
    const url = new URL(location.href);
    url.searchParams.set('seed', seed);
    history.replaceState(null, '', url);

    const built = buildStory(seed);
    state.slides = built.slides;
    state.stats = built.stats;
    state.startedAt = Date.now();
    intro.hidden = true;
    intro.style.display = 'none';
    story.hidden = false;
    go(0);
  }

  function showToast(msg, ms = 3200) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(showToast.t);
    showToast.t = setTimeout(() => toast.classList.remove('show'), ms);
  }

  /* ------------------------------------------------------------------ *
   * Input
   * ------------------------------------------------------------------ */
  $('#start-form').addEventListener('submit', (e) => {
    e.preventDefault();
    state.name = $('#name').value.trim().slice(0, 24);
    const existing = new URL(location.href).searchParams.get('seed');
    start(existing || newSeed());
  });

  // Tap to navigate; press and hold to pause.
  let holdTimer = 0;
  let suppressClick = false;
  [tapPrev, tapNext].forEach((btn) => {
    btn.addEventListener('pointerdown', () => {
      clearTimeout(holdTimer);
      holdTimer = setTimeout(() => { setPaused(true); suppressClick = true; }, 220);
    });
    const release = () => {
      clearTimeout(holdTimer);
      if (suppressClick) setPaused(false);
    };
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('pointerleave', release);
  });
  tapPrev.addEventListener('click', () => { if (suppressClick) { suppressClick = false; return; } prev(); });
  tapNext.addEventListener('click', () => { if (suppressClick) { suppressClick = false; return; } next(); });

  slideEl.addEventListener('click', async (e) => {
    const action = e.target.closest('[data-action]')?.dataset.action;
    if (action === 'again') {
      start(newSeed());
    } else if (action === 'copy') {
      try {
        await navigator.clipboard.writeText(location.href);
        showToast('Link copied! Go share the fun. 🎉');
      } catch {
        showToast(location.href, 6000);
      }
    }
  });

  document.addEventListener('keydown', (e) => {
    if (story.hidden) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
    else if (e.key === ' ' && !e.target.closest('[data-action]')) {
      e.preventDefault();
      setPaused(!state.paused);
    }
  });

  // Leaving the tab: early on it's cute, later it isn't.
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (story.hidden) return;
    const tier = +card.dataset.tier;
    if (document.hidden) {
      hiddenAt = Date.now();
      setPaused(true);
      document.title = tier >= 2 ? 'Come back. We are not done.' : 'Your recap is waiting!';
    } else {
      const away = Math.round((Date.now() - hiddenAt) / 1000);
      setPaused(false);
      document.title = tier >= 3 ? `${BRAND} 👁` : BRAND;
      if (tier >= 2 && away >= 2) showToast(`You left for ${plural(away, 'second', 'seconds')}. We waited.`);
      else if (away >= 2) showToast('Welcome back!');
    }
  });

  // The eyes follow the pointer. With no pointer, they look at the reader.
  const pupils = Array.from(document.querySelectorAll('.pupil'));
  let target = null;
  function aimEyes() {
    const cardRect = card.getBoundingClientRect();
    const tx = target ? target.x : cardRect.left + cardRect.width / 2;
    const ty = target ? target.y : cardRect.top + cardRect.height / 2;
    pupils.forEach((p) => {
      const eye = p.parentElement.getBoundingClientRect();
      const cx = eye.left + eye.width / 2;
      const cy = eye.top + eye.height / 2;
      const angle = Math.atan2(ty - cy, tx - cx);
      const reach = Math.min(1, Math.hypot(tx - cx, ty - cy) / 120);
      p.style.setProperty('--px', `${Math.cos(angle) * eye.width * 0.28 * reach}px`);
      p.style.setProperty('--py', `${Math.sin(angle) * eye.height * 0.22 * reach}px`);
    });
  }
  let aimQueued = false;
  window.addEventListener('pointermove', (e) => {
    target = { x: e.clientX, y: e.clientY };
    if (!aimQueued) {
      aimQueued = true;
      requestAnimationFrame(() => { aimQueued = false; aimEyes(); });
    }
  }, { passive: true });
  window.addEventListener('pointerdown', (e) => { target = { x: e.clientX, y: e.clientY }; aimEyes(); }, { passive: true });
  setInterval(aimEyes, 500); // keep aim correct while blobs drift

  // Stamp the year onto the static page.
  document.title = BRAND;
  $('#brand-year').textContent = RECAP_YEAR;

  // A shared link (?seed=...) is a replay, but still let them enter a name first.
  if (new URL(location.href).searchParams.get('seed')) {
    $('.lede').textContent = 'Someone shared their year with you. Want to see it?';
  }
})();
