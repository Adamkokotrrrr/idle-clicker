// Belt Miner: crack asteroids open. The glowing seam moves around and hits five times as hard.
{
const TONES = [['#d9a06b', '#a86a45', '#f3c793'], ['#c46a5a', '#8c3f44', '#f0a08a'], ['#8f9bd0', '#5b629f', '#c3cdf5'], ['#d8b74f', '#a37c26', '#ffe28c'], ['#5fb7b0', '#317f82', '#a8ebe2']], hp = S => 26 + S.m.n * 3, spot = (S, w, h) => { const r = Math.min(w * .27, h * .25), a = S.m.a; return [w / 2 + Math.cos(a) * r * .6, h * .58 + Math.sin(a) * r * .6, r]; };
const hurt = (S, d, api, w, h) => { S.m.d += d; let g = 0; while (S.m.d >= hp(S) && g++ < 20) { S.m.d -= hp(S); const k = TONES[S.m.n % 5]; S.m.n++; S.mc++; S.m.a = Math.random() * 6.28; api.lump(14, 12, w / 2, h * .45); api.burst(w / 2, h * .58, 46, k, 300); api.beep(140, .3, 'sawtooth', .06); } };
startGame({ id: 'beltminer', cur: 'ore', pts: 'star shards', cores: 'black holes', crew: 'drones', font: 'Oxanium,sans-serif', wave: 'sawtooth', note: 210, popInk: '#fff', popEdge: '#2b0f3a', cols: ['#ff8a5c', '#ffe28c', '#fff', '#7ff0e4'],
  tabs: ['Fleet'], tapUp: 'Drill bit', lab: ['Warp refinery', 'Seam scanner', 'Glowing seams hit 20% harder', 'Deep radar'],
  event: { name: 'Comets', note: 'Comets drift through the belt. Tap one to claim what it carries.', a: 'Solar wind', b: 'Plasma drill', c: 'Comet ice sold' }, auto: ['Laser drones', 'Your drones crack asteroids six times faster on their own.'],
  award: ['Rock breaker', 'Crack # asteroids'], patches: ['Chart update', 'Engine tune', 'Hull plating', 'New sector map', 'Better sensors'],
  gens: [['Mining drone', 'Small, eager, magnetic'], ['Ore scoop', 'Catches the crumbs'], ['Blast crew', 'Loud specialists'], ['Tug ship', 'Hauls whole boulders'], ['Smelter', 'Melts as it flies'], ['Belt station', 'Coffee and docking'], ['Moon base', 'A quarry with a view'], ['Star lifter', 'Skims metal off suns'], ['Wormhole gate', 'Mines somewhere else'], ['Galaxy sieve', 'Shakes out the good bits']],
  mech: { fresh: () => ({ d: 0, n: 0, a: .6 }), mult: S => 1 + .02 * S.m.n,
    tap(S, x, y, w, h, api) { const [sx, sy, r] = spot(S, w, h), hit = Math.hypot(x - sx, y - sy) < Math.max(28, r * .32), k = TONES[S.m.n % 5]; if (hit) { S.m.a = Math.random() * 6.28; api.burst(sx, sy, 14, ['#7ff0e4', '#fff'], 220); } else api.burst(x, y, 4, k); hurt(S, hit ? 5 : 1, api, w, h); return hit ? 5 * (1 + .2 * api.lv()) : 1; },
    tick(S, dt, api, w, h, on) { if (on) hurt(S, dt * (api.auto() ? 6 : 1), api, w, h); }, gauge: S => ({ p: 1 - S.m.d / hp(S), label: 'Asteroid ' + num(S.m.n + 1) + '. Tap the glowing seam' }) },
  draw(c, w, h, t, S, api) {
    c.fillStyle = grad(c, 0, 0, w * .4, h, '#2b0f3a', '#6a2454'); c.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { const x = (i * 137.5 + t * (api.calm ? 0 : 1 + i % 3)) % w, y = (i * 71.3) % h; c.globalAlpha = .35 + (i % 4) * .18; disc(c, x, y, i % 9 ? 1 : 2, '#ffe9d6'); } c.globalAlpha = 1;
    // ringed planet, cropped by the corner
    const R = Math.min(w, h) * .5, px = w * .98, py = h * .98; disc(c, px, py, R, grad(c, px - R, py - R, px + R * .3, py, '#ffa56b', '#d9476a')); c.save(); c.beginPath(); c.arc(px, py, R, 0, 7); c.clip(); [[.5, .1], [.1, .16], [-.35, .08]].forEach(([a, b]) => { c.globalAlpha = .25; disc(c, px, py - R * a, R * 1.1, '#ffd9a8', R * b); }); c.globalAlpha = 1; c.restore(); c.strokeStyle = '#ffd9a8'; c.lineWidth = 7; c.globalAlpha = .75; c.beginPath(); c.ellipse(px, py, R * 1.45, R * .3, -.35, Math.PI * .95, Math.PI * 1.9); c.stroke(); c.globalAlpha = 1;
    const [sx, sy, r] = spot(S, w, h), cx = w / 2, cy = h * .58, k = TONES[S.m.n % 5], sq = r * (1 - .05 * (api.calm ? 0 : api.press)), wear = S.m.d / hp(S);
    // drones orbit, one per kind of ship owned
    const own = S.g.map((n, i) => n ? i : -1).filter(i => i >= 0), ship = (i, front) => { const a = (api.calm ? 0 : t * .5) + i * 6.283 / Math.max(1, own.length), s = Math.sin(a); if (s > 0 !== front) return; const x = cx + Math.cos(a) * Math.min(w * .43, r * 1.75), y = cy + s * r * .5, z = .8 + s * .25 + (own[i] > 4 ? .25 : 0);
      if (front && (t * 2 + i) % 2 < .7) { c.strokeStyle = '#7ff0e4'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(cx + (x - cx) * .35, cy + (y - cy) * .2); c.stroke(); }
      c.save(); c.translate(x, y); c.scale(z, z); box(c, -20, -4, 40, 8, 2, '#8f7bd0'); box(c, -11, -11, 22, 22, 7, '#f3eef8'); box(c, 2, -11, 9, 22, 5, '#c4b4dc'); disc(c, -2, 0, 5, '#ff8a5c'); c.restore(); };
    own.forEach((_, i) => ship(i, false));
    c.save(); c.translate(cx, cy); if (!api.calm) c.rotate(Math.sin(t * .3) * .08); const path = q => { c.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * 6.2832, rr = q * (1 + .13 * Math.sin(i % 14 * 2.4 + S.m.n * 1.7) + .06 * Math.cos(i % 14 * 5)); c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); };
    path(sq); c.fillStyle = k[0]; c.fill(); c.save(); path(sq); c.clip(); disc(c, sq * .55, sq * .6, sq * 1.05, k[1]); disc(c, -sq * .12, -sq * .1, sq * .86, k[0]); disc(c, -sq * .6, -sq * .75, sq * .55, k[2]); disc(c, -sq * .4, -sq * .55, sq * .5, k[0]);
    [[-.4, .3, .2], [.35, -.4, .15], [.15, .45, .13], [-.15, -.35, .1], [.55, .15, .11]].forEach(([a, b, z]) => { disc(c, a * sq, b * sq, z * sq, k[1]); disc(c, a * sq + z * sq * .18, b * sq + z * sq * .2, z * sq * .8, k[0]); });
    c.strokeStyle = '#3a1436'; c.lineWidth = 3; const cr = Math.floor(wear * 8); for (let i = 0; i < cr; i++) { const a = i * 2.4 + S.m.n; c.beginPath(); c.moveTo(Math.cos(a) * sq * .1, Math.sin(a) * sq * .1); c.lineTo(Math.cos(a + .25) * sq * .5, Math.sin(a + .25) * sq * .5); c.lineTo(Math.cos(a - .05) * sq * 1.1, Math.sin(a - .05) * sq * 1.1); c.stroke(); } c.restore(); c.restore();
    const pu = api.calm ? 1 : 1 + .15 * Math.sin(t * 6); c.globalAlpha = .35; disc(c, sx, sy, r * .24 * pu, '#7ff0e4'); c.globalAlpha = 1; c.fillStyle = '#d4fffa'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * .7854, q = r * (i % 2 ? .07 : .17) * pu; c.lineTo(sx + Math.cos(a) * q, sy + Math.sin(a) * q); } c.fill();
    own.forEach((_, i) => ship(i, true));
  } });
}
