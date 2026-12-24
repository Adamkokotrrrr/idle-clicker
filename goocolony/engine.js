// Shared idle engine. Every big amount is stored as its log10, so numbers can grow forever without overflowing.
const Z = -300, l10 = Math.log10, TWO = l10(2);
const add = (a, b) => { if (a < b) [a, b] = [b, a]; return a + l10(1 + 10 ** (b - a)); };
const sub = (a, b) => b >= a ? Z : a + l10(1 - 10 ** (b - a));
const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
const fmt = l => {
  if (l < -2) return '0';
  if (l < 3) { const n = 10 ** l; return n < 10 ? String(+n.toFixed(1)) : String(Math.floor(n + 1e-6)); }
  const e = Math.floor(l + 1e-9), k = Math.floor(e / 3);
  if (k < SUF.length) { const n = 10 ** (l - k * 3); return n.toFixed(n < 10 ? 2 : n < 100 ? 1 : 0) + SUF[k]; }
  return (10 ** (l - e)).toFixed(2) + 'e' + (e < 1e6 ? e : fmt(l10(e)));
};
const num = n => fmt(n > 0 ? l10(n) : Z);
const dur = s => s < 60 ? Math.floor(s) + 's' : s < 3600 ? Math.floor(s / 60) + 'm' : Math.floor(s / 3600) + 'h ' + Math.floor(s % 3600 / 60) + 'm';
const $ = i => document.getElementById(i);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

function startGame(G) {
  const COST = [15, 100, 1100, 12e3, 13e4, 14e5, 2e7, 33e7, 51e8, 75e9].map(l10);
  const RATE = [.1, 1, 8, 47, 260, 1400, 7800, 44e3, 26e4, 16e5].map(l10);
  const R = l10(1.15), R1 = l10(.15), KEY = 'idle-' + G.id, DEV = Math.random().toString(36).slice(2);
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

  // ---------- state ----------
  const fresh = () => ({ v: 1, t: Date.now(), rt: 0, dev: DEV, money: Z, run: Z, all: Z, g: Array(10).fill(0), tapL: 0, res: {}, P: Z, W: Z, perk: {}, C: Z,
    reb: 0, asc: 0, taps: 0, built: 0, ev: 0, mc: 0, play: 0, upd: 0, a: {}, auto: 0, bulk: 0, snd: 1, boostAt: 0, act: 0, sa: 0, base: 0, wp: 0, m: G.mech.fresh() });
  // Unknown or missing fields fall back to defaults, so old saves keep loading after the game is updated.
  const fix = o => {
    const f = fresh(); if (!o || typeof o !== 'object') return f;
    for (const k in f) { const d = f[k], x = o[k];
      if (typeof d === 'number') { if (Number.isFinite(x)) f[k] = x; }
      else if (typeof d === 'string') { if (typeof x === 'string') f[k] = x; }
      else if (Array.isArray(d)) { if (Array.isArray(x)) f[k] = d.map((q, i) => Number.isFinite(x[i]) ? x[i] : q); }
      else if (d && typeof d === 'object') { if (x && typeof x === 'object') f[k] = { ...d, ...JSON.parse(JSON.stringify(x)) }; } }
    return f;
  };
  let S = fresh(), rate = Z, tapVal = 0, buff = null, boost = 0, tab = 'shop', evTimer = 60, press = 0, W = 0, H = 0, parts = [], pops = [];
  const lv = k => S.res[k] || 0, pk = k => S.perk[k] || 0;

  // ---------- economy ----------
  const awards = () => Object.values(S.a).reduce((x, y) => x + y, 0);
  const mult = () => lv('all') * TWO + add(0, S.P - 1) + add(0, S.C - TWO) + pk('prod') * l10(1.5) + Math.max(0, S.upd - 8) * l10(1.15) + l10(1 + .02 * awards());
  const miles = n => Math.floor(n / 25) + (n >= 10 ? 1 : 0);
  const genRate = i => S.g[i] ? RATE[i] + l10(S.g[i]) + miles(S.g[i]) * TWO : Z;
  const baseRate = () => S.g.reduce((a, _, i) => add(a, genRate(i)), Z) + mult();
  const live = () => l10(G.mech.mult(S, lv('mech'))) + (buff && buff.x ? l10(buff.x) : 0) + (boost > 0 ? l10(3) : 0);
  const calc = () => {
    rate = baseRate() + live();
    const flat = S.tapL * TWO + add(0, S.P - 1) + add(0, S.C - TWO) + l10(1 + .02 * awards());
    tapVal = add(flat, rate + l10(.01 + .005 * pk('share'))) + (buff && buff.tap ? l10(buff.tap) : 0);
  };
  const earn = l => { S.money = add(S.money, l); S.run = add(S.run, l); S.all = add(S.all, l); };
  const gCost = i => COST[i] + S.g[i] * R + pk('cheap') * l10(.9);
  const maxN = (i, m) => Math.max(0, Math.floor(add(0, m - gCost(i) + R1) / R + 1e-9));
  const nCost = (i, n) => n === 1 ? gCost(i) : gCost(i) + sub(n * R, 0) - R1;
  const buyGen = (i, n) => { const c = nCost(i, n); if (n < 1 || c > S.money + 1e-12) return false; S.money = sub(S.money, c); S.g[i] += n; S.built += n; calc(); return true; };
  const RES = {
    all: { n: G.lab[0], d: () => 'All production x2', c: L => 4 + L * l10(20) },
    mech: { n: G.lab[1], d: () => G.lab[2], c: L => 4.5 + L * 1.6 },
    luck: { n: G.lab[3], d: () => 'Bonus events show up 10% more often', c: L => 5 + L * 2, max: 20 } };
  const PERK = {
    prod: { n: 'Permanent power', d: () => 'All production x1.5, kept through rebirths', c: L => L },
    start: { n: 'Head start', d: L => 'Begin each run with ' + fmt(3 + L) + ' ' + G.cur, c: L => l10(3) + L * l10(6) },
    share: { n: 'Heavy hands', d: L => 'Each tap also earns ' + (1.5 + .5 * L).toFixed(1) + '% of a second’s income', c: L => l10(2) + L * l10(3), max: 25 },
    off: { n: 'Night shift', d: L => 'Away earnings ' + (60 + 10 * L) + '%, up to ' + (10 + 2 * L) + ' hours', c: L => l10(2) + L * l10(4), max: 5 },
    auto: { n: 'Sleepless buyer', d: () => 'Auto-buy keeps shopping while the game is closed. Needs Auto on in the shop', c: () => l10(25), max: 1 },
    cheap: { n: 'Bulk discount', d: () => 'Everything in the shop costs 10% less', c: L => l10(4) + L * l10(3), max: 20 } };
  const tapCost = () => l10(50) + S.tapL * l10(15);
  const floorL = x => x < 0 ? Z : x < 12 ? l10(Math.floor(10 ** x + 1e-9)) : x;
  const rebGain = () => floorL((S.run - 6) * .35), ascGain = () => floorL((S.P - 5) * .25);

  // ---------- in-game updates: eight that add features, then one every 1000x forever ----------
  const UPD = [
    [2.3, '1.1', 'Bulk buying', 'Buy 1, 10, or as many as you can afford in one tap.'],
    [3.7, '1.2', 'The lab', 'A new tab of upgrades that multiply everything you make.'],
    [4.7, '1.3', G.event.name, G.event.note],
    [6.5, '1.4', 'Rebirth', 'Reset your run for ' + G.pts + ' that boost all production for good.'],
    [8, '1.5', 'Auto-buyer', 'Buys from the shop by itself. Switch it on in the shop.'],
    [10, '1.6', G.auto[0], G.auto[1]],
    [13, '1.7', 'Boost button', 'Triple production for a minute, every five minutes.'],
    [18, '2.0', 'Ascension', 'A second, deeper rebirth. Trade your ' + G.pts + ' for ' + G.cores + '.']];
  const updAt = n => UPD[n] || [18 + 3 * (n - 7), '2.' + (n - 7), G.patches[(n - 8) % G.patches.length], 'All production +15%, for good.'];
  const has = n => S.upd > n;

  // ---------- awards: every family has endless levels ----------
  const AW = {
    all: ['Fortune', n => 'Earn ' + fmt(3 * (n + 1)) + ' ' + G.cur + ' in total', n => S.all / (3 * (n + 1))],
    taps: ['Fast fingers', n => 'Tap ' + num(100 * 4 ** n) + ' times', n => S.taps / (100 * 4 ** n)],
    built: ['Big builder', n => 'Buy ' + num(25 * 2 ** n) + ' things from the shop', n => S.built / (25 * 2 ** n)],
    mc: [G.award[0], n => G.award[1].replace('#', num(10 * 3 ** n)), n => S.mc / (10 * 3 ** n)],
    ev: ['Quick eyes', n => 'Catch ' + num(3 * 2 ** n) + ' ' + G.event.name.toLowerCase(), n => S.ev / (3 * 2 ** n)],
    reb: ['Born again', n => 'Rebirth ' + num((n + 1) * (n + 2) / 2) + ' times', n => S.reb / ((n + 1) * (n + 2) / 2)],
    play: ['Regular', n => 'Play for ' + dur(600 * 2 ** n), n => S.play / (600 * 2 ** n)] };

  // ---------- sound ----------
  let ac;
  const beep = (f, d = .06, type = G.wave, v = .05) => { if (!S.snd) return; try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume().catch(() => {});
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.4, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(); o.stop(t + d); } catch (e) {} };

  // ---------- messages ----------
  const say = m => { const e = $('toast'); e.textContent = m; e.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => e.classList.remove('on'), 2600); };
  const ask = (title, text, yes, fn, danger) => { $('dT').textContent = title; $('dP').textContent = text; const y = $('dY'), d = $('dlg'); y.textContent = yes; y.className = danger ? 'danger' : 'go';
    $('dN').textContent = 'Cancel'; $('dN').hidden = !fn; clearTimeout(ask.t); y.disabled = !!danger; if (danger) ask.t = setTimeout(() => y.disabled = false, 1500);
    y.onclick = () => { d.close(); fn && fn(); }; $('dN').onclick = () => d.close(); if (!d.open) d.showModal(); };

  // ---------- saving: this browser every few seconds, the account or linked copy every 15 ----------
  let docRef = null, busy = false, gen = 0, cloud = 'wait', savedAt = 0;
  const APP = !!window.IDLE_APP; // the home screen app build saves on the device only
  const clock = () => new Date(savedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  let link = '', settled = true, asking = false, told = 0, early = 0; // link: the code shared by linked devices
  const status = () => link ? (cloud === 'ok' ? 'Linked and synced at ' + clock() + '. Your other devices pick this up when you open them.' : cloud === 'wait' ? 'Linked. Checking your other devices…' : 'Linked, but there is no connection right now. This device keeps saving and catches up later.') : APP ? 'Saved on this device automatically. Copy a save code now and then as a backup, or to move to another device.' : cloud === 'ok' ? 'Saved in the game at ' + clock() + '. Open it on any device signed in to your account to carry on.' : cloud === 'wait' ? 'Connecting to your saved progress…' : 'Saved on this device only right now. The game keeps trying to reach your account.';
  const mark = m => { cloud = m; $('saved').textContent = APP ? '' : m === 'ok' ? ', saved' : m === 'wait' ? '' : ', saved on this device'; };
  const local = () => { S.t = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  // Which copy wins: a wipe beats everything; otherwise the copy that was really played (S.act) since the last shared
  // save (S.sa). If both were played apart, ask. Idle income alone never counts as playing.
  function adopt(r) { early = 0; S = fix(r); S.rt = r.t; S.sa = S.base = S.act = r.act || r.t; S.dev = DEV; buff = null; away((Date.now() - r.t) / 1e3); calc(); build(); local(); if (Date.now() - told > 12e4) say('Loaded your saved progress'); told = Date.now(); }
  async function push() { S.t = Math.max(Date.now(), S.rt + 1); S.dev = DEV; const t = S.t, a = S.act, g0 = gen; await docRef.set({ save: JSON.parse(JSON.stringify(S)) }); if (g0 === gen) { S.rt = t; S.sa = a; } }
  function conflict(r) {
    asking = true; const d = $('dlg'), info = s => fmt(s.all) + ' earned, ' + num(s.reb) + ' rebirths'; ask('Which save do you want?', 'You played on two devices while they were apart. This device: ' + info(S) + '. Other device: ' + info(r) + '. The one you don’t pick is replaced.', 'Use the other', () => { asking = false; adopt(r); }, false);
    $('dN').textContent = 'Keep this one'; $('dN').onclick = () => { d.close(); asking = false; S.rt = r.t; S.act = Date.now(); sync(true); }; }
  async function sync(force) {
    if (!docRef || busy || asking) return; busy = true; const g0 = gen, ref = docRef;
    try { const snap = await ref.get();
      if (!(snap.metadata && snap.metadata.fromCache) && g0 === gen && ref === docRef) {
        const r = snap.exists ? fix(snap.data().save) : null, ra = r ? r.act || r.t : 0;
        const blank = S.rt === 0 && !S.built && !S.reb && S.all < 2.3, mine = S.act > S.sa && !blank, theirs = ra > S.sa;
        if (!r) await push();
        else if (r.wp !== S.wp && !(blank && !S.wp)) r.wp > S.wp ? adopt(r) : await push();
        else if (r.t <= S.rt) { if (force || mine || Date.now() - S.rt > 3e5) await push(); }
        else if (ra === S.act) await push();
        else if (!mine || r.base === S.act) adopt(r);
        else if (!theirs) await push();
        else conflict(r);
        savedAt = Date.now(); mark('ok'); local(); }
    } catch (e) { mark('off'); } busy = false; settled = true; if (early) { S.act = early; early = 0; } if (g0 !== gen || ref !== docRef) sync(true);
  }
  // Leaving: if we just heard from the shared copy, send the last bit straight away; the page may not live long enough to ask again.
  const flush = () => { local(); if (!docRef || busy || asking) return; if (link && cloud === 'ok' && Date.now() - savedAt < 9e4 && S.act > S.sa) push().then(local).catch(() => {}); else sync(); };
  const resume = () => { if (!docRef) return; settled = false; setTimeout(() => { settled = true; if (early) { S.act = early; early = 0; } }, 7e3); sync(); };
  const played = ev => { if (!(ev.target.closest && ev.target.closest('#stage,#bars,#panel .row,#panel .seg'))) return; if (docRef && !busy && S.act <= S.sa && Date.now() - savedAt > 3e3 && cloud === 'ok') { settled = false; sync(); } if (settled) S.act = Date.now(); else early = Date.now(); };
  addEventListener('pointerdown', played, true); addEventListener('keydown', played, true);

  // ---------- linked devices: every device with the same code shares one save per game ----------
  // The shared copy lives on several free public Nostr relays (NIP-78 app data). The link code is stretched into a signing
  // key and an encryption key, so relays only ever hold scrambled text and only linked devices can replace it.
  const LINK = APP && !!window.NOSTR && !!(window.crypto && crypto.subtle), AB = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const RELAYS = window.IDLE_RELAYS || ['wss://nos.lol', 'wss://relay.primal.net', 'wss://nostr.mom', 'wss://relay.snort.social', 'wss://relay.nostr.net', 'wss://purplerelay.com'];
  const net = RELAYS.map(url => ({ url, ws: null, wait: null })), subs = new Map(), oks = new Map(); let subN = 0;
  const open = n => { if (n.ws && n.ws.readyState === 1) return Promise.resolve(n.ws); if (n.wait) return n.wait;
    return n.wait = new Promise((ok, no) => { let w; try { w = new WebSocket(n.url); } catch (e) { n.wait = null; return no(e); } const k = setTimeout(() => w.close(), 6e3);
      w.onopen = () => { clearTimeout(k); n.ws = w; n.wait = null; ok(w); }; w.onclose = w.onerror = () => { clearTimeout(k); if (n.ws === w) n.ws = null; n.wait = null; no(0); };
      w.onmessage = m => { let j; try { j = JSON.parse(m.data); } catch (e) { return; } const s = subs.get(j[1]); if (j[0] === 'EVENT' && s) s.ev(j[2]); else if (j[0] === 'EOSE' && s) s.end(1); else if (j[0] === 'CLOSED' && s) s.end(0); else if (j[0] === 'OK' && oks.has(j[1])) oks.get(j[1])(j[2]); }; }); };
  // Ask every relay; settle once all have answered, or shortly after three have. Fewer than `min` answers counts as offline.
  const query = (filter, min) => new Promise((ok, no) => { const id = 'q' + ++subN; let good = 0, left = net.length, best = null, over = false, soon;
    const fin = () => { if (over) return; over = true; clearTimeout(hard); clearTimeout(soon); subs.delete(id); net.forEach(n => { if (n.ws && n.ws.readyState === 1) n.ws.send(JSON.stringify(['CLOSE', id])); }); best || good >= min ? ok(best) : no(0); };
    const hard = setTimeout(fin, 7e3), end = g => { good += g; if (--left <= 0) fin(); else if (good >= 3 && !soon) soon = setTimeout(fin, 900); };
    subs.set(id, { ev: v => { if (v && v.pubkey === filter.authors[0] && (!best || v.created_at > best.created_at) && NOSTR.verifyEvent(v)) best = v; }, end });
    net.forEach(n => open(n).then(w => w.send(JSON.stringify(['REQ', id, filter]))).catch(() => end(0))); });
  const publish = ev => new Promise((ok, no) => { let good = 0, left = net.length, over = false; const fin = () => { if (over) return; over = true; clearTimeout(k); oks.delete(ev.id); good ? ok() : no(0); }, k = setTimeout(fin, 6e3), one = y => { if (y) good++; if (--left <= 0 || good >= 3) fin(); };
    oks.set(ev.id, one); const m = JSON.stringify(['EVENT', ev]); net.forEach(n => { if (n.ws && n.ws.readyState === 1) n.ws.send(m); else open(n).then(w => w.send(m)).catch(() => one(false)); }); });
  const keys = async c => { const te = new TextEncoder(), raw = await crypto.subtle.importKey('raw', te.encode(c), 'PBKDF2', false, ['deriveBits']), b = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('idle-clickers-link'), iterations: 3e5 }, raw, 512)), sk = b.slice(0, 32);
    return { sk, pk: NOSTR.getPublicKey(sk), aes: await crypto.subtle.importKey('raw', b.slice(32), 'AES-GCM', false, ['encrypt', 'decrypt']) }; };
  const b64 = u => btoa(String.fromCharCode(...u)), un64 = s => Uint8Array.from(atob(s), q => q.charCodeAt(0));
  const linkRef = c => { const key = keys(c), d = 'idle-' + G.id; let seen = 0; key.catch(() => {});
    return { key,
      async get() { const k = await key, v = await query({ kinds: [30078], authors: [k.pk], '#d': [d] }, 3); if (!v) return { exists: false }; seen = Math.max(seen, v.created_at); const u = un64(v.content), p = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, k.aes, u.slice(12)), o = JSON.parse(new TextDecoder().decode(p)); return { exists: true, data: () => o }; },
      async set(v) { const k = await key, iv = crypto.getRandomValues(new Uint8Array(12)), p = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k.aes, new TextEncoder().encode(JSON.stringify(v)))), u = new Uint8Array(12 + p.length); u.set(iv); u.set(p, 12);
        seen = Math.max(seen + 1, Math.floor(Date.now() / 1e3)); await publish(NOSTR.finalizeEvent({ kind: 30078, created_at: seen, tags: [['d', d]], content: b64(u) }, k.sk)); } }; };
  const setLink = c => { link = c; docRef = c ? linkRef(c) : null; mark('wait'); try { c ? localStorage.setItem('idle-link', c) : localStorage.removeItem('idle-link'); } catch (e) {} };
  const joinLink = async c => { S.rt = S.sa = S.base = 0; if (!S.act) S.act = Date.now(); setLink(c); await sync(true); build(); };
  const pretty = c => c.match(/.{4}/g).join('-');
  function linkDlg(enter) {
    const d = $('codes'), x = $('codeText'), y = $('codeY'), p = $('codeP'); $('codeT').textContent = enter ? 'Enter a link code' : 'Your link code'; x.value = enter ? '' : pretty(link); x.readOnly = !enter; y.disabled = false; y.textContent = enter ? 'Link' : 'Copy';
    p.textContent = enter ? 'Type the code shown on your other device.' : 'On your other device, open a game, go to More, tap “Enter a link code” and type this. One code works for all four games. Anyone with it can change your saves, so keep it private.';
    y.onclick = async () => {
      if (!enter) { try { await navigator.clipboard.writeText(x.value); p.textContent = 'Copied.'; } catch (e) { p.textContent = 'Hold the code above to copy it, or just type it on the other device.'; } return; }
      const c = x.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 12) { p.textContent = 'A link code has 12 letters and numbers.'; return; }
      y.disabled = true; p.textContent = 'Linking…'; let found; try { found = await query({ kinds: [30078], authors: [(await linkRef(c).key).pk], limit: 5 }, 2); } catch (e) { y.disabled = false; p.textContent = 'Couldn’t connect. Check your internet and try again.'; return; }
      y.disabled = false; if (!found) { p.textContent = 'No device is using that code. Check it and try again.'; return; } d.close(); say('Linked'); joinLink(c); };
    d.showModal(); }
  async function newLink() { const n = crypto.getRandomValues(new Uint32Array(12)); await joinLink([...n].map(v => AB[v % AB.length]).join('')); if (cloud !== 'ok') { setLink(''); build(); say('Couldn’t connect. Check your internet and try again.'); return; } linkDlg(false); }
  function away(sec) {
    sec = Math.max(0, sec); calc(); const cap = (8 + 2 * pk('off')) * 3600, s = Math.min(sec, cap), eff = l10(.5 + .1 * pk('off')), r = baseRate() + eff;
    if (s < 5 || r < -100) return; let got = r + l10(s); const had = S.built;
    if (pk('auto') && has(4) && S.auto) { // replay the time away in slices, shopping after each one, so income grows as it goes
      const n = Math.min(400, Math.ceil(s / 5)); got = Z; for (let i = 0; i < n; i++) { const v = baseRate() + eff + l10(s / n); earn(v); got = add(got, v); autobuy(); }
    } else earn(got);
    const bought = S.built - had;
    if (sec > 60) ask('Welcome back', 'You were gone ' + dur(sec) + (sec > cap ? ' (the first ' + dur(cap) + ' count)' : '') + '. Your ' + G.crew + ' made ' + fmt(got) + ' ' + G.cur + (bought ? ', and auto-buy picked up ' + num(bought) + ' things for the shop' : '') + '.', 'Collect');
  }

  // ---------- actions ----------
  const api = {
    calm, get press() { return press; }, get S() { return S; }, get rate() { return rate; }, auto: () => has(5), lv: () => lv('mech'), say, beep,
    lump(sec, taps, x, y) { const v = add(rate + l10(sec), tapVal + l10(taps)); earn(v); api.pop(x ?? W / 2, y ?? H * .4, '+' + fmt(v), 1); return v; },
    pop(x, y, txt, big) { if (pops.length > 24) pops.shift(); pops.push({ x, y, txt, big, a: 1 }); },
    burst(x, y, n, cols, sp = 160) { if (calm) return; for (let i = 0; i < n && parts.length < 140; i++) { const a = Math.random() * 6.28, v = sp * (.3 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * .5, a: 1, r: 2 + Math.random() * 4, c: cols[i % cols.length] }); } } };
  function tap(x, y) {
    const m = G.mech.tap(S, x, y, W, H, api); S.taps++; press = 1;
    if (m > 0) { const v = tapVal + l10(m); earn(v); api.pop(x + (Math.random() - .5) * 30, y - 14, '+' + fmt(v), m > 1.5); }
    beep(G.note * (1 + Math.random() * .15) * (m > 1.5 ? 1.5 : 1));
  }
  function spawnEvent() { const e = $('ev'); e.hidden = false; e.style.left = 12 + Math.random() * 62 + '%'; e.style.top = 22 + Math.random() * 40 + '%'; clearTimeout(spawnEvent.t); spawnEvent.t = setTimeout(() => e.hidden = true, 13e3); }
  function catchEvent() {
    $('ev').hidden = true; S.ev++; beep(880, .25, 'triangle', .08); const k = Math.random();
    if (k < .4) { buff = { x: 7, left: 30, n: G.event.a }; say(G.event.a + ': production x7 for 30s'); }
    else if (k < .65) { buff = { tap: 20, left: 12, n: G.event.b }; say(G.event.b + ': taps x20 for 12s'); }
    else say(G.event.c + ': +' + fmt(api.lump(600, 40)) + ' ' + G.cur);
  }
  const clearRun = () => { S.money = Z; S.run = Z; S.g = Array(10).fill(0); S.tapL = 0; S.res = {}; S.m = G.mech.fresh(); buff = null; if (pk('start')) S.money = 2 + pk('start'); };
  function rebirth() { const g = rebGain(); if (g < 0) return; ask('Rebirth?', 'Your money, shop and lab reset. You gain ' + fmt(g) + ' ' + G.pts + ', worth +' + fmt(g + 1) + '% production for good.', 'Rebirth', () => {
    const q = rebGain(); S.P = add(S.P, q); S.W = add(S.W, q); S.reb++; clearRun(); done('Reborn with ' + fmt(S.P) + ' ' + G.pts); }); }
  function ascend() { const g = ascGain(); if (g < 0) return; ask('Ascend?', 'Everything a rebirth resets, plus all ' + G.pts + ' and perks. You gain ' + fmt(g) + ' ' + G.cores + ', each +50% production for good.', 'Ascend', () => {
    S.C = add(S.C, ascGain()); S.P = S.W = Z; S.perk = {}; S.asc++; clearRun(); done('Ascended with ' + fmt(S.C) + ' ' + G.cores); }); }
  const done = m => { S.act = Date.now(); calc(); api.burst(W / 2, H / 2, 60, G.cols, 320); beep(330, .5, 'triangle', .08); say(m); build(); local(); sync(); };
  function wipe() { ask('Delete all progress?', 'This erases everything: money, shop, rebirths, ascensions, awards and updates, ' + (link ? 'on every linked device' : APP ? 'on this device' : 'on this device and in your account') + '. It can’t be undone.', 'Delete everything', () => {
    const rt = S.rt, snd = S.snd; gen++; S = fresh(); S.rt = rt; S.act = S.wp = Date.now(); S.snd = snd; buff = null; boost = 0; $('ev').hidden = true; tab = 'shop'; calc(); build(); local(); sync(); say('Everything deleted. Fresh start.'); }, true); }
  function install() { const u = updAt(S.upd); if (S.all < u[0]) return; S.upd++; calc(); build(); beep(660, .3, 'triangle', .08); ask('Version ' + u[1] + ': ' + u[2], u[3], 'Nice'); }

  // ---------- save codes: move progress between the artifact, the app and other devices ----------
  const PRE = 'IDLE1.' + G.id + '.';
  const toCode = () => PRE + btoa(JSON.stringify({ ...S, t: Date.now(), rt: 0, dev: '' }));
  const readCode = s => { s = s.replace(/\s+/g, ''); if (!s.startsWith(PRE)) throw 0; const o = JSON.parse(atob(s.slice(PRE.length))); if (!o || typeof o !== 'object' || !Array.isArray(o.g) || !Number.isFinite(o.all)) throw 0; return o; };
  function codes(load) {
    const d = $('codes'), x = $('codeText'), y = $('codeY'); $('codeT').textContent = load ? 'Load a save code' : 'Your save code'; x.value = load ? '' : toCode(); x.readOnly = !load;
    $('codeP').textContent = load ? 'Paste a code copied from this same game. It replaces the progress you have here.' : 'Copy this, then paste it into the same game somewhere else.'; y.textContent = load ? 'Load' : 'Copy';
    y.onclick = async () => {
      if (!load) { let ok = false; try { await navigator.clipboard.writeText(x.value); ok = true; } catch (e) { x.focus(); x.select(); try { ok = document.execCommand('copy'); } catch (e) {} } $('codeP').textContent = ok ? 'Copied. Paste it into the same game somewhere else.' : 'Hold the code above, choose Select all, then Copy.'; return; }
      let o; try { o = readCode(x.value); } catch (e) { $('codeP').textContent = 'That isn’t a save code for this game. Check that you copied all of it.'; return; }
      const rt = S.rt, t = o.t; gen++; const wp = S.wp, sa = S.sa; S = fix(o); S.rt = rt; S.wp = wp; S.sa = sa; S.act = Date.now(); S.dev = DEV; buff = null; d.close(); away((Date.now() - (Number.isFinite(t) ? t : Date.now())) / 1e3); calc(); build(); local(); sync(); say('Save loaded'); };
    d.showModal(); }

  // ---------- panel ----------
  let rows = [];
  const row = (box, o) => { const r = el('button', 'row ' + (o.cls || '')); r.type = 'button'; const a = el('span', 'txt'), n = el('b'), d = el('small'), p = el('span', 'price'); a.append(n, d); r.append(a, p); r.onclick = () => { if (o.buy()) { beep(G.note * 1.6, .1); refresh(); } }; box.append(r); rows.push(() => { const s = o.get(); r.hidden = !!s.hide; n.textContent = s.n; d.textContent = s.d; p.textContent = s.p; r.disabled = !s.ok; }); };
  const head = (box, t, s) => { box.append(el('h2', '', t)); if (s) box.append(el('p', 'note', s)); };
  const live$ = (box, cls, f) => { const e = el('p', cls); box.append(e); rows.push(() => { e.textContent = f(); }); };
  const levels = (box, defs, store, wallet, unit, spend) => { for (const k in defs) row(box, {
    get: () => { const L = store()[k] || 0, q = defs[k], mx = q.max && L >= q.max; return { n: q.n + (L ? ' · level ' + L : ''), d: mx ? 'Fully upgraded' : q.d(L), p: mx ? 'Max' : fmt(q.c(L)) + unit, ok: !mx && wallet() >= q.c(L) - 1e-12 }; },
    buy: () => { const L = store()[k] || 0, q = defs[k]; if ((q.max && L >= q.max) || wallet() < q.c(L) - 1e-12) return false; spend(q.c(L)); store()[k] = L + 1; calc(); return true; } }); };
  const need = (box, n) => { const u = updAt(n); head(box, 'Not here yet', 'Arrives with version ' + u[1] + ', at ' + fmt(u[0]) + ' ' + G.cur + ' earned in total.'); };
  const VIEW = {
    shop(b) {
      if (has(0)) { const bar = el('div', 'seg'); ['Buy 1', 'Buy 10', 'Buy max'].forEach((t, i) => { const x = el('button', S.bulk === i ? 'on' : '', t); x.onclick = () => { S.bulk = i; build(); }; bar.append(x); });
        if (has(4)) { const x = el('button', S.auto ? 'on' : '', S.auto ? 'Auto on' : 'Auto off'); x.onclick = () => { S.auto = S.auto ? 0 : 1; build(); }; bar.append(x); } b.append(bar); }
      row(b, { cls: 'hot', get: () => ({ n: G.tapUp + (S.tapL ? ' · level ' + S.tapL : ''), d: 'Taps are worth x2. Now ' + fmt(tapVal) + ' a tap', p: fmt(tapCost()), ok: S.money >= tapCost() - 1e-12 }),
        buy: () => { const c = tapCost(); if (S.money < c - 1e-12) return false; S.money = sub(S.money, c); S.tapL++; calc(); return true; } });
      G.gens.forEach((g, i) => { const cnt = () => S.bulk === 1 ? 10 : S.bulk === 2 ? Math.max(1, maxN(i, S.money)) : 1;
        row(b, { get: () => { const n = cnt(), c = nCost(i, n), own = S.g[i], nx = own < 10 ? 10 : (Math.floor(own / 25) + 1) * 25;
          return { hide: i > 1 && !own && !S.g[i - 1], n: g[0] + (own ? ' · ' + num(own) : ''), d: own ? '+' + fmt(genRate(i) + mult()) + ' a second. x2 at ' + num(nx) : g[1], p: fmt(c) + (n > 1 ? '\nfor ' + num(n) : ''), ok: S.money >= c - 1e-12 }; }, buy: () => buyGen(i, cnt()) }); });
    },
    lab(b) { if (!has(1)) return need(b, 1); head(b, 'The lab', 'These reset when you rebirth.'); levels(b, RES, () => S.res, () => S.money, '', c => { S.money = sub(S.money, c); }); },
    reb(b) {
      if (!has(3)) return need(b, 3);
      head(b, fmt(S.P) + ' ' + G.pts, 'Together they give +' + fmt(S.P + 1) + '% production. Spending them on perks keeps the bonus.');
      row(b, { cls: 'big', get: () => { const g = rebGain(); return { n: 'Rebirth now', d: g < 0 ? 'Earn ' + fmt(6) + ' this run first' : 'Reset the run and start stronger', p: '+' + fmt(g), ok: g >= 0 }; }, buy: () => { rebirth(); return false; } });
      b.append(el('h2', '', 'Perks')); live$(b, 'note', () => fmt(S.W) + ' ' + G.pts + ' left to spend'); levels(b, PERK, () => S.perk, () => S.W, '', c => { S.W = sub(S.W, c); });
      if (has(7)) { head(b, 'Ascension', 'You hold ' + fmt(S.C) + ' ' + G.cores + '.'); row(b, { cls: 'big', get: () => { const g = ascGain(); return { n: 'Ascend', d: g < 0 ? 'Collect ' + fmt(5) + ' ' + G.pts + ' first' : 'Reset rebirths too, for ' + G.cores, p: '+' + fmt(g), ok: g >= 0 }; }, buy: () => { ascend(); return false; } }); }
    },
    awd(b) { live$(b, 'lead', () => awards() + ' awards, +' + 2 * awards() + '% production'); for (const k in AW) { const r = el('div', 'aw'), n = el('b'), d = el('small'), i = el('i'), w = el('span', 'bar'); w.append(i); r.append(n, d, w); b.append(r); rows.push(() => { const L = S.a[k] || 0; n.textContent = AW[k][0] + (L ? ' · level ' + L : ''); d.textContent = AW[k][1](L); i.style.width = Math.max(0, Math.min(1, AW[k][2](L))) * 100 + '%'; }); } },
    more(b) {
      const u = updAt(S.upd); head(b, 'Version ' + (S.upd ? updAt(S.upd - 1)[1] : '1.0'));
      row(b, { cls: 'big', get: () => ({ n: 'Next: ' + u[1] + ' ' + u[2], d: u[3], p: S.all >= u[0] ? 'Install' : 'at ' + fmt(u[0]), ok: S.all >= u[0] }), buy: () => { install(); return false; } });
      if (S.upd) { const d = el('details'), s = el('summary', '', 'Past updates'); d.append(s); for (let i = S.upd - 1; i >= Math.max(0, S.upd - 12); i--) d.append(el('p', 'note', updAt(i)[1] + ' ' + updAt(i)[2] + '. ' + updAt(i)[3])); b.append(d); }
      b.append(el('h2', '', 'Saved progress')); live$(b, 'note', status); const sn = el('button', 'wide', 'Save now'); sn.onclick = async () => { local(); await sync(true); refresh(); say(cloud === 'ok' || APP ? 'Progress saved' : 'Saved on this device'); }; b.append(sn);
      const cc = el('button', 'wide', 'Copy save code'), lc = el('button', 'wide', 'Load a save code'); cc.onclick = () => codes(false); lc.onclick = () => codes(true); b.append(cc, lc);
      if (LINK) { b.append(el('h2', '', 'Linked devices')); const bt = (t, f) => { const q = el('button', 'wide', t); q.onclick = f; b.append(q); };
        if (link) { bt('Show link code', () => linkDlg(false)); bt('Unlink this device', () => ask('Unlink this device?', 'Your progress stays here, but it stops syncing with your other devices.', 'Unlink', () => { setLink(''); build(); })); }
        else { b.append(el('p', 'note', 'Link your devices once and they share the same progress. No more copying save codes.')); bt('Link another device', newLink); bt('Enter a link code', () => linkDlg(true)); } }
      b.append(el('h2', '', 'Your stats')); [['Earned in total', () => fmt(S.all)], ['Taps', () => num(S.taps)], ['Rebirths', () => num(S.reb)], ['Ascensions', () => num(S.asc)], ['Time played', () => dur(S.play)]].forEach(([n, f]) => { const r = el('p', 'stat'), v = el('b'); r.append(el('span', '', n), v); b.append(r); rows.push(() => { v.textContent = f(); }); });
      b.append(el('h2', '', 'Settings')); const s = el('button', 'wide', S.snd ? 'Sound is on' : 'Sound is off'); s.onclick = () => { S.snd = S.snd ? 0 : 1; build(); }; const w = el('button', 'wide danger', 'Delete all progress'); w.onclick = wipe; b.append(s, w);
    } };
  const TABS = [['shop', G.tabs[0]], ['lab', 'Lab'], ['reb', 'Rebirth'], ['awd', 'Awards'], ['more', 'More']];
  function build() { rows = []; const b = $('panel'), same = b.dataset.tab === tab, y = b.scrollTop; b.replaceChildren(); b.dataset.tab = tab; VIEW[tab](b); refresh(); b.scrollTop = same ? y : 0; }
  $('tabs').append(...TABS.map(([k, n]) => { const x = el('button', '', n); x.type = 'button'; x.id = 'tab-' + k; x.onclick = () => { tab = k; build(); }; return x; }));
  function refresh() {
    rows.forEach(f => f()); $('money').textContent = fmt(S.money); $('rate').textContent = fmt(rate) + ' ' + G.cur + ' a second';
    const g = G.mech.gauge(S, api); $('gl').textContent = g.label; $('gb').style.width = Math.max(0, Math.min(1, g.p)) * 100 + '%'; $('gb').className = g.hot ? 'hot' : '';
    const tags = []; if (buff) tags.push(buff.n + ' ' + Math.ceil(buff.left) + 's'); if (boost > 0) tags.push('Boost ' + Math.ceil(boost) + 's'); $('buffs').textContent = tags.join('   ');
    const bb = $('boost'), cd = Math.ceil((S.boostAt - Date.now()) / 1e3); bb.hidden = !has(6) || boost > 0; bb.disabled = cd > 0; bb.textContent = cd > 0 ? 'Boost in ' + (cd < 60 ? cd + 's' : Math.ceil(cd / 60) + 'm') : 'Boost x3';
    const up = S.all >= updAt(S.upd)[0]; $('upd').hidden = !up; if (up) $('upd').textContent = 'Update ' + updAt(S.upd)[1] + ' is ready. Install';
    const dot = { lab: has(1) && Object.keys(RES).some(k => !(RES[k].max && lv(k) >= RES[k].max) && S.money >= RES[k].c(lv(k))), reb: has(3) && Object.keys(PERK).some(k => !(PERK[k].max && pk(k) >= PERK[k].max) && S.W >= PERK[k].c(pk(k)) - 1e-12) || has(3) && rebGain() >= Math.max(0, S.P), more: up };
    TABS.forEach(([k]) => { const x = $('tab-' + k); x.classList.toggle('on', k === tab); x.setAttribute('aria-pressed', k === tab); x.classList.toggle('dot', !!dot[k] && k !== tab); });
  }

  // ---------- loop ----------
  function step(dt) {
    calc(); if (rate > -100) earn(rate + l10(dt)); S.play += dt; G.mech.tick(S, dt, api, W, H, rate > -100);
    if (buff && (buff.left -= dt) <= 0) buff = null; if (boost > 0) boost -= dt;
    if (has(2) && (evTimer -= dt) <= 0) { evTimer = (50 + Math.random() * 80) / (1 + .1 * lv('luck')); spawnEvent(); }
    for (const k in AW) { let L = S.a[k] || 0, c = 0; while (AW[k][2](L) >= 1 && c++ < 50) L++; if (L > (S.a[k] || 0)) { S.a[k] = L; say('Award: ' + AW[k][0] + ' level ' + L + ', +2% production'); beep(520, .2, 'triangle', .06); } }
  }
  function autobuy() { if (!has(4) || !S.auto) return; for (let i = 9; i >= 0; i--) { const n = maxN(i, S.money - TWO); if (n > 0) buyGen(i, n); } if (S.money - TWO >= tapCost()) { S.money = sub(S.money, tapCost()); S.tapL++; } for (const k in RES) { const L = lv(k), c = RES[k].c(L); if (!(RES[k].max && L >= RES[k].max) && S.money - TWO >= c) { S.money = sub(S.money, c); S.res[k] = L + 1; } } calc(); }
  const cv = $('cv'), cx = cv.getContext('2d');
  const size = () => { const r = $('tap').getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); };
  const ro = new ResizeObserver(size); ro.observe($('tap'));
  let last = 0, ui = 0, au = 0, sv = 0, cl = 0;
  function frame() {
    requestAnimationFrame(frame); const now = Date.now(); let dt = (now - last) / 1e3; last = now; if (dt <= 0) return; if (dt > 5) { away(dt); dt = .02; }
    step(dt); press = Math.max(0, press - dt * 6);
    if ((ui += dt) > .15) { ui = 0; refresh(); } if ((au += dt) > .5) { au = 0; autobuy(); } if ((sv += dt) > 5) { sv = 0; local(); } if ((cl += dt) > (link ? 60 : 15)) { cl = 0; sync(); }
    if (!W) return; cx.clearRect(0, 0, W, H); G.draw(cx, W, H, now / 1e3 % 1e5, S, api, dt);
    parts = parts.filter(p => (p.a -= dt * 1.4) > 0); for (const p of parts) { p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt; cx.globalAlpha = p.a; cx.fillStyle = p.c; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 7); cx.fill(); }
    pops = pops.filter(p => (p.a -= dt * (p.big ? .8 : 1.5)) > 0); cx.textAlign = 'center'; cx.lineJoin = 'round';
    for (const p of pops) { p.y -= 50 * dt; cx.globalAlpha = Math.min(1, p.a * 2); cx.font = '700 ' + (p.big ? 26 : 18) + 'px ' + G.font; cx.lineWidth = 4; cx.strokeStyle = G.popEdge; cx.strokeText(p.txt, p.x, p.y); cx.fillStyle = G.popInk; cx.fillText(p.txt, p.x, p.y); } cx.globalAlpha = 1;
  }

  // ---------- input ----------
  $('tap').addEventListener('pointerdown', e => { e.preventDefault(); const r = cv.getBoundingClientRect(); tap(e.clientX - r.left, e.clientY - r.top); });
  $('tap').addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); tap(W / 2, H * .55); } });
  $('ev').onclick = catchEvent; $('upd').onclick = install;
  $('boost').onclick = () => { if (Date.now() < S.boostAt) return; boost = 60; S.boostAt = Date.now() + 36e4; say('Boost: production x3 for 60s'); refresh(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); else resume(); });
  addEventListener('pagehide', local); $('codeN').onclick = () => $('codes').close(); $('dlg').addEventListener('cancel', e => { if (asking) e.preventDefault(); });

  // ---------- start ----------
  let begun = false;
  const boot = d => { if (begun) return; begun = true; let a = null; try { a = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} if (d && d.S && (!a || d.S.t > a.t)) a = d.S;
    S = fix(a); last = Date.now(); if (a) away((last - S.t) / 1e3); calc(); size(); build(); frame();
    if (APP) { let c = ''; try { c = localStorage.getItem('idle-link') || ''; } catch (e) {} if (LINK && /^[A-Z0-9]{12}$/.test(c)) { setLink(c); build(); resume(); } return; }
    settled = false; setTimeout(() => settled = true, 7e3);
    (async () => { try { if (!window.claude || !claude.use) return mark('off'); const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return mark('off'); const id = await user.id(); if (!id) return mark('off'); docRef = db.doc('data/users/' + id + '/save'); sync(); } catch (e) { mark('off'); settled = true; } })(); };
  const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => { S.t = Date.now(); return { S }; });
  if (hot && hot.ready) { hot.ready(boot); setTimeout(boot, 2500); } else boot(hot && hot.data);
  if (APP && 'serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {}); navigator.serviceWorker.ready.then(() => { let seen = 1; try { seen = localStorage.getItem(KEY + '-ready'); localStorage.setItem(KEY + '-ready', 1); } catch (e) {} if (!seen) say('Ready to play without wifi'); });
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); }
  window.game = { get S() { return S; }, set S(x) { S = fix(x); calc(); build(); }, step, autobuy, install, tap, calc, fmt, rebGain, get rate() { return rate; }, get tapVal() { return tapVal; }, forceReb() { S.P = add(S.P, rebGain()); S.W = S.P; S.reb++; clearRun(); calc(); }, build, spawnEvent, away, sync };
}
// Canvas helpers shared by the four scenes
const box = (c, x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const disc = (c, x, y, r, f, ry) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, r, ry || r, 0, 0, 7); c.fill(); };
const grad = (c, x0, y0, x1, y1, ...s) => { const g = c.createLinearGradient(x0, y0, x1, y1); s.forEach((q, i) => g.addColorStop(i / (s.length - 1), q)); return g; };
