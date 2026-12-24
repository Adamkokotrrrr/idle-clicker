// Overclock: tapping heats the chip. Hotter means faster, until it throttles.
startGame({ id: 'overclock', cur: 'FLOPS', pts: 'silicon', cores: 'golden dies', crew: 'rigs', font: '"Chakra Petch",sans-serif', wave: 'square', note: 300, popInk: '#fff3dc', popEdge: '#06302f', cols: ['#f0a35c', '#ffe0a8', '#fff', '#d9793a'],
  tabs: ['Parts'], tapUp: 'Core voltage', lab: ['Smaller process', 'Better thermal paste', 'The chip cools 8% faster and boosts higher', 'Signal scanner'],
  event: { name: 'Power surges', note: 'Glowing surges cross the board. Tap one for a big bonus.', a: 'Turbo mode', b: 'Unlocked multiplier', c: 'Cache hit' }, auto: ['Auto-tuner', 'Keeps the chip warm at 60% heat, so the boost never fully drops.'],
  award: ['Heat seeker', 'Throttle the chip # times'], patches: ['BIOS refresh', 'Microcode patch', 'New drivers', 'Firmware tune', 'Kernel rebuild'],
  gens: [['Case fan', 'Moves some air'], ['RAM stick', 'More room to think'], ['SSD', 'No more waiting'], ['Graphics card', 'Thousands of tiny cores'], ['Liquid cooler', 'Pump, radiator, silence'], ['Second socket', 'Two chips, one board'], ['Server rack', '42 units of noise'], ['Data centre', 'Has its own power station'], ['Quantum fridge', 'Colder than space'], ['Planet brain', 'The whole crust computes']],
  mech: { fresh: () => ({ heat: 0, thr: 0 }),
    mult: (S, L) => S.m.thr > 0 ? .5 : 1 + S.m.heat * (2 + .15 * L),
    tap(S, x, y, w, h, api) { const m = S.m; if (m.thr > 0) return .5; m.heat += .036; if (m.heat >= 1) { m.heat = 1; m.thr = 4; S.mc++; api.say('Too hot! Throttling for 4 seconds'); api.beep(110, .4, 'sawtooth', .06); api.burst(w / 2, h * .56, 30, ['#ff5a36', '#ffb27a', '#fff']); } return 1 + m.heat * 2; },
    tick(S, dt, api) { const m = S.m; if (m.thr > 0) { m.thr -= dt; m.heat = Math.max(.3, m.heat - dt * .18); } else { const lo = api.auto() ? .6 : 0; m.heat = m.heat > lo ? Math.max(lo, m.heat - dt * .11 * (1 + .08 * api.lv())) : Math.min(lo, m.heat + dt * .1); } },
    gauge: (S, api) => ({ p: S.m.heat, hot: S.m.heat > .82 || S.m.thr > 0, label: S.m.thr > 0 ? 'Throttling, let it cool' : Math.round(30 + S.m.heat * 70) + '°C, running at x' + (1 + S.m.heat * (2 + .15 * api.lv())).toFixed(1) }) },
  draw(c, w, h, t, S, api) {
    c.fillStyle = grad(c, 0, 0, w, h, '#11625b', '#0a413f'); c.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h * .57, q = Math.min(w * .2, h * .2), heat = S.m.heat;
    // component slots around the chip, joined by copper traces
    const slots = Array.from({ length: 10 }, (_, i) => { const L = i % 2 ? 1 : -1, r = Math.floor(i / 2); return [cx + L * Math.min(w * .4, 230), h * .33 + r * h * .125, L]; });
    c.lineWidth = 3; slots.forEach(([x, y, L], i) => { const on = S.g[i] > 0, yy = cy + (Math.floor(i / 2) - 2) * q * .3, mx = cx + L * (q + (x * L - cx * L - q) * (.3 + .09 * Math.floor(i / 2)));
      c.strokeStyle = on ? '#e59a55' : '#1c7a70'; c.beginPath(); c.moveTo(x, y); c.lineTo(mx, y); c.lineTo(mx, yy); c.lineTo(cx + L * q, yy); c.stroke();
      if (on && !api.calm) { const a = Math.abs(x - mx), b = Math.abs(y - yy), d = Math.abs(mx - cx - L * q); let p = ((t * .5 + i * .37) % 1) * (a + b + d), px, py; if (p < a) { px = x - L * p; py = y; } else if (p < a + b) { px = mx; py = y + Math.sign(yy - y) * (p - a); } else { px = mx - L * (p - a - b); py = yy; } disc(c, px, py, 4, '#fff0cf'); } });
    slots.forEach(([x, y], i) => { const on = S.g[i] > 0, s = Math.min(26, h * .05); box(c, x - s + 3, y - s * .8 + 4, s * 2, s * 1.6, 4, 'rgba(0,0,0,.28)'); box(c, x - s, y - s * .8, s * 2, s * 1.6, 4, on ? '#15191c' : '#0d504b');
      if (!on) return; const k = i % 5; c.save(); c.translate(x, y);
      if (k === 0) { disc(c, 0, 0, s * .68, '#3a4348'); c.rotate(api.calm ? 0 : t * 9); for (let j = 0; j < 5; j++) { c.rotate(1.2566); c.fillStyle = '#c9d3d6'; c.beginPath(); c.ellipse(s * .33, 0, s * .3, s * .12, .5, 0, 7); c.fill(); } disc(c, 0, 0, s * .16, '#15191c'); }
      else if (k === 1) for (let j = -1; j < 2; j++) { box(c, j * s * .55 - s * .18, -s * .55, s * .36, s * 1.1, 2, '#e59a55'); box(c, j * s * .55 - s * .18, -s * .55, s * .36, s * .25, 2, '#ffe0a8'); }
      else if (k === 2) { box(c, -s * .7, -s * .4, s * .8, s * .8, 2, '#c9d3d6'); box(c, s * .25, -s * .4, s * .45, s * .35, 2, '#e59a55'); box(c, s * .25, s * .05, s * .45, s * .35, 2, '#e59a55'); }
      else if (k === 3) { box(c, -s * .75, -s * .45, s * 1.5, s * .9, 3, '#4b565b'); [-1, 1].forEach(j => { disc(c, j * s * .36, 0, s * .28, '#15191c'); disc(c, j * s * .36, 0, s * .1, '#e59a55'); }); }
      else { for (let j = -2; j < 3; j++) box(c, j * s * .3 - s * .08, -s * .5, s * .16, s, 1, '#c9d3d6'); disc(c, 0, 0, s * .26, '#e59a55'); } c.restore(); });
    // socket, pins and heat spreader
    const s = q * (1 - .05 * (api.calm ? 0 : api.press)); box(c, cx - q * 1.22 + 6, cy - q * 1.22 + 9, q * 2.44, q * 2.44, 12, 'rgba(0,0,0,.3)'); box(c, cx - q * 1.22, cy - q * 1.22, q * 2.44, q * 2.44, 12, '#15191c');
    for (let i = -7; i < 8; i++) for (const sd of [-1, 1]) { c.fillStyle = '#e59a55'; c.fillRect(cx + i * q * .148 - 2, cy + sd * q * 1.1 - 3, 4, 6); c.fillRect(cx + sd * q * 1.1 - 3, cy + i * q * .148 - 2, 6, 4); }
    box(c, cx - s, cy - s, s * 2, s * 2, 14, grad(c, cx - s, cy - s, cx + s, cy + s, '#f4f7f7', '#b4bfc2', '#87959a'));
    c.globalAlpha = Math.max(0, heat - .15) * .95; box(c, cx - s, cy - s, s * 2, s * 2, 14, grad(c, cx, cy - s, cx, cy + s, '#ff8a3d', '#f0371f')); c.globalAlpha = 1;
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx - s + 12, cy - s + 2); c.lineTo(cx + s - 14, cy - s + 2); c.stroke();
    c.fillStyle = heat > .5 ? '#fff' : '#27343a'; c.textAlign = 'center'; c.font = '700 ' + s * .52 + 'px "Chakra Petch",sans-serif'; c.fillText((3.2 + heat * 4 + S.tapL * .1).toFixed(1), cx, cy + s * .12); c.font = '600 ' + s * .24 + 'px "Chakra Petch",sans-serif'; c.fillText('GHz', cx, cy + s * .46);
    if (S.m.thr > 0 && !api.calm) for (let i = 0; i < 4; i++) { const p = (t * .7 + i / 4) % 1; c.globalAlpha = .35 * (1 - p); disc(c, cx + Math.sin(t * 2 + i * 2) * s * .5, cy - s - p * h * .2, 10 + p * 22, '#fff'); } c.globalAlpha = 1;
  } });
