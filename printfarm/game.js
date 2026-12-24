// Print farm: every tap lays a layer. Finished prints sell for a bonus and build reputation.
{
const SHAPES = [['Vase', t => .5 + .34 * Math.sin(t * 5.4 + .4) * (1 - t * .3)], ['Rocket', t => t < .2 ? .85 - t * 2.2 : t < .65 ? .42 : .42 * Math.sqrt(Math.max(.02, (1 - t) / .35))], ['Trophy', t => t < .16 ? .55 : t < .42 ? .14 : .3 + .62 * Math.sqrt((t - .42) / .58)], ['Chess pawn', t => t < .15 ? .62 : t < .6 ? .44 - t * .4 : .36 * Math.sqrt(Math.max(.03, 1 - ((t - .79) / .21) ** 2))], ['Egg', t => .62 * Math.sqrt(Math.max(.03, 1 - ((t - .42) / (t < .42 ? .44 : .58)) ** 2))], ['Tower', t => t > .84 ? .56 : .42 + .03 * Math.sin(t * 40)], ['Spinning top', t => t < .55 ? .08 + t * 1.35 : t < .72 ? .82 - (t - .55) * 3.5 : .12], ['Mushroom', t => t < .45 ? .24 : .8 * Math.sqrt(Math.max(.03, 1 - (t - .45) / .55))]];
const FIL = [['#ff6a13', '#d94f00'], ['#1f8fff', '#0b69cc'], ['#ffc21a', '#dd9c00'], ['#e8336d', '#b81a50'], ['#18a999', '#0d7f73'], ['#6a4bd8', '#4c31ad']], N = 24;
const shape = (c, n, x, y, w, h, k, cap) => { const f = SHAPES[n % SHAPES.length][1], col = FIL[n % FIL.length], lh = h / N; for (let i = 0; i < k; i++) { const r = f((i + .5) / N) * w / 2, yy = y - (i + 1) * lh; c.fillStyle = col[0]; c.beginPath(); c.roundRect(x - r, yy, r * 2, lh + .6, cap ? lh / 2 : 0); c.fill(); c.fillStyle = col[1]; c.beginPath(); c.roundRect(x + r * .35, yy, r * .65, lh + .6, cap ? lh / 2 : 0); c.fill(); if (cap) { c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(x - r * .8, yy + lh * .15, r * .7, Math.max(1, lh * .2)); } } };
const layer = (S, k, api, w, h) => { const m = S.m; m.p += k; let g = 0; while (m.p >= N && g++ < 20) { m.p -= N; m.n++; S.mc++; api.lump(8 * (1 + .25 * api.lv()), 8, w / 2, h * .45); api.burst(w / 2, h * .6, 26, FIL[(m.n - 1) % FIL.length]); api.beep(700, .15, 'triangle', .06); } };
startGame({ id: 'printfarm', cur: 'coins', pts: 'golden nozzles', cores: 'master spools', crew: 'printers', font: 'Rubik,sans-serif', wave: 'triangle', note: 420, popInk: '#23262b', popEdge: '#fff', cols: ['#ff6a13', '#1f8fff', '#ffc21a', '#e8336d'],
  tabs: ['Farm'], tapUp: 'Hotter hotend', lab: ['Faster firmware', 'Premium finish', 'Finished prints sell for 25% more', 'Shop window'],
  event: { name: 'Rush orders', note: 'A rush order slides in now and then. Tap it before it leaves.', a: 'Print frenzy', b: 'Golden touch', c: 'Rush order paid' }, auto: ['Dual nozzles', 'Printers lay three times as many layers on their own.'],
  award: ['Print master', 'Finish # prints'], patches: ['Slicer update', 'Quieter motors', 'Better supports', 'New filament', 'Camera upgrade'],
  gens: [['Starter printer', 'Wobbly but willing'], ['Heated bed', 'Nothing warps now'], ['Enclosed printer', 'Keeps the warmth in'], ['Colour changer', 'Four spools at once'], ['Resin printer', 'Tiny, perfect details'], ['Print wall', 'A dozen side by side'], ['Robot arm', 'Clears beds all night'], ['Metal printer', 'Lasers and powder'], ['House printer', 'Pours whole streets'], ['Orbital foundry', 'Prints without gravity']],
  mech: { fresh: () => ({ p: 8, n: 0 }), mult: S => 1 + Math.min(5, S.m.n * .01) + Math.max(0, Math.log10(Math.max(1, S.m.n / 500))),
    tap(S, x, y, w, h, api) { layer(S, 1, api, w, h); return 1; }, tick(S, dt, api, w, h, on) { if (on) layer(S, dt * (api.auto() ? 3 : 1), api, w, h); },
    gauge: S => ({ p: S.m.p / N, label: SHAPES[S.m.n % SHAPES.length][0] + ', layer ' + Math.floor(S.m.p) + ' of ' + N + '. Sold ' + num(S.m.n) }) },
  draw(c, w, h, t, S, api) {
    c.fillStyle = '#ffd9bd'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffc79f'; c.fillRect(0, h * .86, w, h * .14);
    // shelves of finished prints, either side of the machine
    const pw = Math.min(w * .5, h * .62), cx = w / 2, m = S.m, side = (w - pw * 1.15) / 2;
    for (let r = 0; r < 3; r++) for (const sd of [0, 1]) { const y = h * (.44 + r * .16), x0 = sd ? w - side : 0; box(c, x0, y, side, 7, 0, '#a85f33'); c.fillStyle = 'rgba(120,50,10,.18)'; c.fillRect(x0, y + 7, side, 5); const per = Math.max(1, Math.floor(side / 40)); for (let j = 0; j < per; j++) { const k = m.n - 1 - (r * 2 * per + sd * per + j); if (k >= 0) shape(c, k, x0 + side * (j + .5) / per, y, 26, h * .085, N, 0); } }
    // printer frame
    const x = cx - pw / 2, top = h * .33, bot = h * .83, ph = bot - top; box(c, x - 8, top + 8, pw + 28, ph + 4, 14, 'rgba(120,50,10,.2)'); box(c, x - 10, top, pw + 20, ph, 14, '#2b2f36'); box(c, x + 6, top + 14, pw - 12, ph - 40, 6, grad(c, 0, top, 0, bot, '#59616c', '#3b4149')); box(c, x + 6, top + 14, (pw - 12) * .3, ph - 40, 6, 'rgba(255,255,255,.05)');
    const bed = bot - 34, oh = ph * .62, y = bed - oh * m.p / N, on = SHAPES[m.n % SHAPES.length][1];
    box(c, x + 16, bed, pw - 32, 7, 3, '#c98f3a'); shape(c, m.n, cx, bed, pw * .6, oh, Math.floor(m.p), 1);
    // gantry and toolhead ride on the current layer
    const reach = on(Math.min(.99, m.p / N)) * pw * .3, hx = cx + Math.sin(api.calm ? 0 : t * 7) * reach, hy = y - 8 - (api.calm ? 0 : api.press * 3);
    box(c, x + 6, hy - 25, pw - 12, 7, 3, '#aeb6bf'); box(c, hx - 17, hy - 36, 34, 25, 5, '#f4f5f6'); box(c, hx + 5, hy - 36, 12, 25, 5, '#cfd5da'); disc(c, hx - 4, hy - 24, 6, '#2b2f36'); c.fillStyle = '#c98f3a'; c.beginPath(); c.moveTo(hx - 7, hy - 11); c.lineTo(hx + 7, hy - 11); c.lineTo(hx + 2, hy); c.lineTo(hx - 2, hy); c.fill(); disc(c, hx, hy + 2, 3.5, FIL[m.n % FIL.length][0]);
    box(c, x + 8, bot - 20, 46, 12, 3, '#8fe3c8'); box(c, x + pw - 20, bot - 20, 12, 12, 6, '#ff6a13');
  } });
}
