// Aura Store: product film. A pure function of time: window.seek(t) paints frame t (lib/motion.js).
// Timing is in beats (u) on the measured grid (beats.json, 130 bpm); docs/shotlist.md is the plan.
// Every screen is a real capture of the running app; the hero art is the site's own.
import * as M from './lib/motion.js';

const { W, H, FORMAT, E, prog, lerp, clamp, springU, springKeys, SPRING, layout, glyph, text, fill, cover, rrect, crop, hash01, bump, kf, wobble } = M;
const P = FORMAT.portrait, SQ = FORMAT.square;
const S = FORMAT.safe;
const pick = FORMAT.pick;

// the site's tokens (web/src/styles/swag.css)
const C = { night: '#030608', sky1: '#2b6d84', sky2: '#1b4f63', sky3: '#0f3141', sky4: '#071822', red: '#ff2e2e', ink: '#ecebe6', dim: 'rgba(255,255,255,0.64)' };
const WIDE = (s, w = 820) => `${w} expanded ${Math.round(s)}px Display`;
const BODY = (s, w = 460) => `${w} ${Math.round(s)}px Display`;
const MONO = (s, w = 500) => `${w} ${Math.round(s)}px UI`;

// Every accent: [beat, label, sfx, opts]. sfx.mjs voices each one, so sound can't drift from picture.
const HITS = [
  [0, 'label types on', 'type', { len: 1.0 }],
  [0, 'AURA lands', 'thud'],
  [1, 'STORE lands', 'pop', { pitch: 'D5' }],
  [4, 'tagline', 'blip', { pitch: 'A5' }],
  [8, 'hero reveal', 'impact'],
  [12, 'pull back', 'whoosh', { len: 0.5 }],
  [14, 'frame lands', 'thud'],
  [16, 'drop: the storefront', 'impact'],
  [20, 'scroll to the garments', 'whoosh', { len: 0.45, from: 900, to: 2600 }],
  [24, 'scroll to featured', 'whoosh', { len: 0.45, from: 900, to: 2600, pan: 0.2 }],
  [28, 'search opens', 'click'],
  [29, 'typing', 'type', { len: 1.1 }],
  [33, 'filtered shop', 'click'],
  [38, 'product', 'whoosh', { len: 0.4, from: 2400, to: 700 }],
  [42, 'add to bag', 'click'],
  [43, 'bag slides in', 'whoosh', { len: 0.35, from: 600, to: 2200, pan: 0.4 }],
  [44, 'bag lands', 'pop', { pitch: 'F5' }],
  [48, 'the Command Center', 'impact'],
  [52, 'KPIs lift', 'whoosh', { len: 0.4 }],
  [54, 'revenue lifts', 'thud'],
  ...[58, 60, 62, 64, 66, 68, 70].map((b, i) => [b, `montage cut ${i + 1}`, 'click']),
  [72, 'the stack', 'sub', { len: 0.6 }],
  ...[72.5, 73.5, 74.5, 75.5, 76.5, 77.5, 78.5, 79.5, 80.5].map((b, i) => [b, `stack item ${i + 1}`, 'blip', { pitch: ['D5', 'F5', 'A5', 'C6', 'D6', 'F6', 'A6', 'C7', 'D7'][i] }]),
  [82, 'every screen', 'whoosh', { len: 0.45 }],
  [85, 'tablet', 'thud'],
  [88, 'phone', 'thud'],
  [92, 'final hero', 'swell'],
  [92.01, 'angel rises', 'crash', { len: 1.6 }],
  [98, 'end card', 'impact'],
  [99, 'logo', 'bell', { pitch: 'D6' }],
];

// ---------------------------------------------------------------- shared art
let GRAIN, SHADOW, WORD;
function init() {
  GRAIN = document.createElement('canvas'); GRAIN.width = GRAIN.height = 256;
  const g = GRAIN.getContext('2d'); const img = g.createImageData(256, 256); const rnd = M.mulberry32(20260929);
  for (let i = 0; i < img.data.length; i += 4) { const v = rnd() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
  g.putImageData(img, 0, 0);
  // the red word with its glow, drawn once
  const ws = pick({ '16x9': 150, '9x16': 132, '1x1': 120 });
  WORD = document.createElement('canvas');
  const wc = WORD.getContext('2d'); wc.font = WIDE(ws, 900);
  WORD.width = Math.ceil(wc.measureText('ETERNAL').width + ws * 1.2); WORD.height = Math.ceil(ws * 1.6);
  const w2 = WORD.getContext('2d'); w2.font = WIDE(ws, 900); w2.textAlign = 'center'; w2.fillStyle = C.red;
  w2.shadowColor = 'rgba(255,30,30,0.6)'; w2.shadowBlur = 40; w2.fillText('ETERNAL', WORD.width / 2, WORD.height * 0.62);
  SHADOW = document.createElement('canvas'); SHADOW.width = 640; SHADOW.height = 440;
  const s = SHADOW.getContext('2d'); s.filter = 'blur(26px)'; s.fillStyle = 'rgba(0,0,0,1)'; rrect(s, 60, 60, 520, 320, 24); s.fill();
}
function sky(ctx, glow = 1) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, C.sky1); g.addColorStop(0.30, C.sky2); g.addColorStop(0.56, C.sky3); g.addColorStop(0.78, C.sky4); g.addColorStop(1, C.night);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const r = ctx.createRadialGradient(W / 2, H * 0.22, 0, W / 2, H * 0.22, Math.max(W, H) * 0.62);
  r.addColorStop(0, `rgba(78,160,186,${0.42 * glow})`); r.addColorStop(1, 'rgba(78,160,186,0)');
  ctx.fillStyle = r; ctx.fillRect(0, 0, W, H);
}
function grain(ctx, u, a = 0.13) {
  const k = Math.floor(u * 6), ox = Math.floor(hash01(k, 7) * 256), oy = Math.floor(hash01(k, 11) * 256);
  ctx.save(); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'overlay';
  ctx.translate(-ox, -oy); ctx.fillStyle = ctx.createPattern(GRAIN, 'repeat'); ctx.fillRect(ox, oy, W, H);
  ctx.restore();
}
function vignette(ctx, a = 0.55) {
  const r = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.78);
  r.addColorStop(0, 'rgba(3,6,8,0)'); r.addColorStop(1, `rgba(3,6,8,${a})`);
  ctx.fillStyle = r; ctx.fillRect(0, 0, W, H);
}
function shadow(ctx, x, y, w, h, a = 0.7) {
  ctx.save(); ctx.globalAlpha *= a; ctx.drawImage(SHADOW, x - w * 0.115, y - h * 0.1875 + h * 0.07, w * 1.23, h * 1.375); ctx.restore();
}
// silver: the site's title gradient, in glyph-local coordinates (baseline at y = 0)
function silver(ctx, size) {
  const g = ctx.createLinearGradient(0, -size * 0.78, 0, size * 0.04);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.38, '#eef3f4'); g.addColorStop(0.62, '#a9bcc3'); g.addColorStop(0.8, '#e9eff0'); g.addColorStop(1, '#8fa6ae');
  return g;
}
// a wide silver title, glyph by glyph: springs up from u0, optional exit
function title(ctx, u, str, x, y, size, u0, { align = 'left', color, track = 0.035, stagger = 0.035, out, cfg = SPRING.bouncy, rise = 0.55, weight = 820 } = {}) {
  const f = WIDE(size, weight), L = layout(ctx, str, f, track * size);
  const x0 = align === 'center' ? x - L.width / 2 : align === 'right' ? x - L.width : x;
  const col = color || silver(ctx, size);
  L.glyphs.forEach((g, j) => {
    const k = springU(u, u0 + j * stagger, cfg);
    if (k <= 0.001) return;
    let yy = y + (1 - k) * size * rise, a = clamp(k * 1.4);
    if (out) { const o = E.inCubic(prog(u, out + j * 0.012, out + 0.6 + j * 0.012)); yy -= o * size * 0.9; a *= 1 - o; }
    if (a <= 0.001) return;
    ctx.save(); ctx.globalAlpha *= a; glyph(ctx, g.ch, x0 + g.cx, yy, f, col); ctx.restore();
  });
  return L;
}
// mono label with the red dot
function label(ctx, u, str, x, y, size, u0, { align = 'left', typeOn = false, alpha = 1 } = {}) {
  const p = typeOn ? prog(u, u0, u0 + 1.2) : E.outCubic(prog(u, u0, u0 + 0.6));
  if (p <= 0) return;
  const s = typeOn ? str.slice(0, Math.ceil(str.length * p)) : str;
  const f = MONO(size), track = size * 0.18;
  const L = layout(ctx, str, f, track);
  const x0 = align === 'center' ? x - (L.width + size) / 2 : x;
  ctx.save(); ctx.globalAlpha *= alpha * (typeOn ? 1 : p);
  ctx.beginPath(); ctx.arc(x0 + size * 0.32, y - size * 0.34, size * 0.3, 0, M.TAU); ctx.fillStyle = C.red; ctx.shadowColor = C.red; ctx.shadowBlur = size * 0.8; ctx.fill(); ctx.shadowBlur = 0;
  text(ctx, s, x0 + size * 1.05, y + (typeOn ? 0 : (1 - p) * size * 0.6), f, C.dim, 'left', track);
  ctx.restore();
}
function body(ctx, u, str, x, y, size, u0, { align = 'left', color = 'rgba(255,255,255,0.8)', maxW } = {}) {
  const p = E.outCubic(prog(u, u0, u0 + 0.8));
  if (p <= 0) return;
  ctx.save(); ctx.globalAlpha *= p;
  const lines = maxW ? wrap(ctx, str, BODY(size), maxW) : [str];
  lines.forEach((l, i) => text(ctx, l, x, y + i * size * 1.45 + (1 - p) * size, BODY(size), color, align));
  ctx.restore();
}
function wrap(ctx, str, f, maxW) {
  ctx.font = f; const out = []; let line = '';
  for (const w of str.split(' ')) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }
  if (line) out.push(line);
  return out;
}
function pill(ctx, str, x, y, size, a = 1) {
  if (a <= 0) return;
  const f = MONO(size), L = layout(ctx, str, f, size * 0.14), pw = L.width + size * 1.8, ph = size * 2.1;
  ctx.save(); ctx.globalAlpha *= a;
  rrect(ctx, x, y - ph * 0.68, pw, ph, ph / 2); ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1.4; ctx.stroke();
  text(ctx, str, x + size * 0.9, y, f, 'rgba(255,255,255,0.78)', 'left', size * 0.14);
  ctx.restore();
}

// ---------------------------------------------------------------- devices (real screens inside)
function browser(ctx, b, paint, addr = 'aura.store', a = 1) {
  const { x, y, w, h } = b; const bar = Math.max(16, w * 0.026), r = Math.max(6, w * 0.011);
  ctx.save(); ctx.globalAlpha *= a;
  shadow(ctx, x, y, w, h);
  rrect(ctx, x, y, w, h, r); ctx.fillStyle = '#0b0f12'; ctx.fill();
  ctx.save(); rrect(ctx, x, y, w, h, r); ctx.clip();
  ctx.fillStyle = '#12171b'; ctx.fillRect(x, y, w, bar);
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x + bar * 0.62 + i * bar * 0.56, y + bar / 2, bar * 0.17, 0, M.TAU); ctx.fillStyle = '#2c3439'; ctx.fill(); }
  const pw = Math.min(w * 0.34, 520), ph = bar * 0.6;
  rrect(ctx, x + w / 2 - pw / 2, y + bar / 2 - ph / 2, pw, ph, ph / 2); ctx.fillStyle = '#0a0e11'; ctx.fill();
  text(ctx, addr, x + w / 2, y + bar / 2 + bar * 0.13, MONO(bar * 0.36), 'rgba(255,255,255,0.5)', 'center', bar * 0.02);
  ctx.beginPath(); ctx.rect(x, y + bar, w, h - bar); ctx.clip();
  paint({ x, y: y + bar, w, h: h - bar });
  ctx.restore();
  rrect(ctx, x, y, w, h, r); ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.restore();
}
// a generic device: bezel radius and inset scale with its width (phone, tablet, desktop panel)
function device(ctx, b, paint, { radius = 0.14, inset = 0.035, a = 1 } = {}) {
  const { x, y, w, h } = b; const r = w * radius, i = w * inset;
  ctx.save(); ctx.globalAlpha *= a;
  shadow(ctx, x, y, w, h);
  const g = ctx.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#262e33'); g.addColorStop(1, '#0b0e10');
  rrect(ctx, x, y, w, h, r); ctx.fillStyle = g; ctx.fill();
  rrect(ctx, x, y, w, h, r); ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.save(); rrect(ctx, x + i, y + i, w - 2 * i, h - 2 * i, Math.max(2, r - i)); ctx.clip();
  paint({ x: x + i, y: y + i, w: w - 2 * i, h: h - 2 * i });
  ctx.restore();
  ctx.restore();
}
const phoneBox = (cx, top, w) => ({ x: cx - w / 2, y: top, w, h: w * (2532 / 1170) + w * 0.07 });
function card(ctx, b, paint, a = 1) {
  ctx.save(); ctx.globalAlpha *= a; shadow(ctx, b.x, b.y, b.w, b.h, 0.6);
  ctx.save(); rrect(ctx, b.x, b.y, b.w, b.h, 14); ctx.clip(); paint(b); ctx.restore();
  rrect(ctx, b.x, b.y, b.w, b.h, 14); ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.restore();
}
// a tall full-page capture seen through a screen, scrolled to fraction s (0 = top)
function scrollShot(ctx, img, b, s) {
  const vh = img.width * (b.h / b.w), sy = clamp(s) * Math.max(0, img.height - vh);
  crop(ctx, img, [0, sy, img.width, vh], b.x, b.y, b.w, b.h);
}
function cursor(ctx, x, y, click = 0, a = 1) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a;
  if (click > 0) { ctx.beginPath(); ctx.arc(x, y, 14 + click * 26, 0, M.TAU); ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - click)})`; ctx.lineWidth = 2; ctx.stroke(); }
  ctx.translate(x, y); const s = pick({ '16x9': 1.15, '9x16': 1.3, '1x1': 1.05 }); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 26); ctx.lineTo(6.5, 20); ctx.lineTo(11, 30); ctx.lineTo(15, 28); ctx.lineTo(10.5, 18.5); ctx.lineTo(19, 18.5); ctx.closePath();
  ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#05080a'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.restore();
}
const lerpBox = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) });

// where the screen sits beside a feature title, per format
function featureBox() {
  if (P) return null;                                             // portrait uses its own layouts
  if (SQ) { const w = W * 0.84; return { x: (W - w) / 2, y: H * 0.36, w, h: w * 0.625 + w * 0.026 }; }
  const w = W * 0.56; return { x: W * 0.395, y: H * 0.15, w, h: w * 0.625 + w * 0.026 };
}
// the feature title block (number, name, one line of what it does)
function featureTitle(ctx, u, u0, n, name, line, out) {
  const size = pick({ '16x9': 82, '9x16': 72, '1x1': 50 });
  u0 -= 0.7; // already moving on the cut
  const x = P ? W / 2 : S.x, align = P ? 'center' : 'left';
  const top = pick({ '16x9': H * 0.36, '9x16': S.y + 90, '1x1': S.y + 40 });
  if (P) label(ctx, u, n, W / 2, top - size * 0.9, 22, u0, { align: 'center' }); else label(ctx, u, n, x, top - size * 0.95, 18, u0);
  const lines = name.split('\n');
  lines.forEach((l, i) => title(ctx, u, l, x, top + size * 0.25 + i * size * 1.02, size, u0 + 0.15 + i * 0.25, { align, stagger: 0.02, out }));
  const ly = top + size * 0.25 + lines.length * size * 1.02 + size * 0.15;
  body(ctx, u, line, x, ly, pick({ '16x9': 24, '9x16': 28, '1x1': 22 }), u0 + 0.8, { align, maxW: P ? W * 0.82 : SQ ? W * 0.84 : W * 0.31 });
}

// ---------------------------------------------------------------- S1 hook (0-8)
function sHook(ctx, u) {
  fill(ctx, C.night);
  ctx.save(); ctx.globalAlpha = 0.55 + 0.4 * E.outCubic(prog(u, 0, 4)); sky(ctx, 0.9); ctx.restore();
  const push = E.inExpo(prog(u, 6.2, 8));
  ctx.save(); M.zoomAbout(ctx, 1 + push * 1.8, W / 2, H * 0.48); ctx.globalAlpha = 1 - push;
  const size = pick({ '16x9': 150, '9x16': 168, '1x1': 150 });
  const cy = pick({ '16x9': H * 0.53, '9x16': H * 0.47, '1x1': H * 0.53 });
  label(ctx, u, 'Aura Store · 2026', W / 2, cy - size * pick({ '16x9': 0.98, '9x16': 1.95, '1x1': 1.95 }), pick({ '16x9': 20, '9x16': 26, '1x1': 20 }), 0, { align: 'center', typeOn: true });
  if (P || SQ) {
    title(ctx, u, 'AURA', W / 2, cy - size * 0.55, size, -0.3, { align: 'center' });
    title(ctx, u, 'STORE', W / 2, cy + size * 0.48, size, 0.9, { align: 'center' });
  } else {
    title(ctx, u, 'AURA', W / 2 - size * 0.22, cy, size, -0.3, { align: 'right' });
    title(ctx, u, 'STORE', W / 2 + size * 0.22, cy, size, 0.9, { align: 'left' });
  }
  body(ctx, u, 'Define your aura.', W / 2, cy + size * pick({ '16x9': 0.62, '9x16': 1.32, '1x1': 1.3 }), pick({ '16x9': 30, '9x16': 38, '1x1': 30 }), 4, { align: 'center' });
  ctx.restore();
  vignette(ctx, 0.6); grain(ctx, u);
}

// ---------------------------------------------------------------- S2 hero reveal (8-16)
function sHero(ctx, u, I) {
  sky(ctx);
  const shrink = springU(u, 12, SPRING.gentle);
  const zoom = lerp(1.0, 1.1, E.inOutSine(prog(u, 8, 12))) * lerp(1, 0.94, shrink);
  const img = P ? I.mHero : SQ ? I.tHero : I.hero;
  const full = { x: 0, y: 0, w: W, h: H };
  if (SQ) {
    const th = H * 0.8, tw = th * (1640 / 2360), end = { x: (W - tw) / 2, y: H * 0.13, w: tw, h: th };
    const b = lerpBox(full, end, shrink);
    if (shrink < 0.01) cover(ctx, img, 0, 0, W, H, { fx: 0.5, fy: 0.15, zoom });
    else device(ctx, b, (s) => cover(ctx, img, s.x, s.y, s.w, s.h, { fx: 0.5, fy: 0.15, zoom }), { radius: lerp(0, 0.06, shrink), inset: lerp(0, 0.03, shrink) });
  } else if (P) {
    const end = phoneBox(W / 2, H * 0.17, W * 0.48);
    const b = lerpBox(full, end, shrink);
    if (shrink < 0.01) cover(ctx, img, 0, 0, W, H, { fx: 0.5, fy: 0.2, zoom });
    else device(ctx, b, (s) => cover(ctx, img, s.x, s.y, s.w, s.h, { fx: 0.5, fy: 0.2, zoom }), { radius: lerp(0, 0.14, shrink), inset: lerp(0, 0.035, shrink) });
  } else {
    const w = SQ ? W * 0.86 : W * 0.78; const end = { x: (W - w) / 2, y: SQ ? H * 0.2 : H * 0.12, w, h: w * 0.625 + w * 0.026 };
    const b = lerpBox(full, end, shrink);
    if (shrink < 0.01) cover(ctx, img, 0, 0, W, H, { fx: 0.5, fy: 0.3, zoom });
    else browser(ctx, b, (s) => cover(ctx, img, s.x, s.y, s.w, s.h, { fx: 0.5, fy: 0.3, zoom }), 'aura.store');
  }
  // foreground clouds: parallax depth while full bleed, gone once the frame forms
  const ca = 1 - clamp(shrink * 2);
  if (ca > 0) {
    ctx.save(); ctx.globalAlpha = ca * 0.85;
    const t = prog(u, 8, 16);
    ctx.drawImage(I.cloudA, lerp(-W * 0.25, -W * 0.05, t), H * 0.62, W * 0.5, W * 0.5 * (I.cloudA.height / I.cloudA.width));
    ctx.drawImage(I.cloudB, lerp(W * 0.75, W * 0.52, t), H * 0.55, W * 0.55, W * 0.55 * (I.cloudB.height / I.cloudB.width));
    ctx.restore();
  }
  // light sweep across the glass
  const sw = prog(u, 9, 12);
  if (sw > 0 && sw < 1) {
    const x = lerp(-W * 0.4, W * 1.2, E.inOutCubic(sw));
    const g = ctx.createLinearGradient(x - W * 0.15, 0, x + W * 0.15, H);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.10)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  label(ctx, u, 'The real store, running', P ? W / 2 : S.x, P ? S.y + 20 : SQ ? H * 0.12 : H * 0.07, pick({ '16x9': 18, '9x16': 24, '1x1': 18 }), 13.5, { align: P ? 'center' : 'left' });
  vignette(ctx, 0.45); grain(ctx, u, 0.1);
}

// ---------------------------------------------------------------- S3 storefront (16-28)
function sStore(ctx, u, I) {
  sky(ctx);
  const enter = springU(u, 15.4, SPRING.snappy);
  featureTitle(ctx, u, 16.2, '01 · The storefront', P ? 'The\nstorefront' : 'The\nstorefront', 'A scroll-driven hero, twelve pieces with clean cut-outs, filters and instant search.', 27.2);
  const s = kf(u, [[16, 0], [17.5, 0], [20, 0.115], [22.5, 0.115], [24, 0.3], [25.6, 0.3], [27.8, 0.58]], E.inOutCubic);
  const lift = (1 - enter) * H * 0.12;
  if (P) {
    const b = phoneBox(W / 2, H * 0.33 + lift, W * 0.48);
    device(ctx, b, (sc) => scrollShot(ctx, I.phoneScroll, sc, s * 0.85));
  } else {
    const b = featureBox(); b.y += lift;
    browser(ctx, b, (sc) => {
      scrollShot(ctx, I.homeScroll, sc, s);
      const cx = sc.x + sc.w * kf(u, [[17, 0.7], [19.5, 0.5], [23, 0.62], [26, 0.42]]), cy = sc.y + sc.h * kf(u, [[17, 0.3], [19.5, 0.52], [23, 0.45], [26, 0.6]]);
      cursor(ctx, cx, cy, 0, E.outCubic(prog(u, 17, 18)));
    }, 'aura.store');
  }
  grain(ctx, u, 0.1);
}

// ---------------------------------------------------------------- S4 find it fast (28-38)
function sFind(ctx, u, I) {
  sky(ctx);
  featureTitle(ctx, u, 28.2, '02 · Find it fast', 'Find it\nfast', 'Instant search with typo tolerance, filters by size, colour and collection.', 37.2);
  const cut = u >= 33;
  const t = cut ? springU(u, 32.5, SPRING.snappy) : springU(u, 27.4, SPRING.snappy);
  const img = cut ? I.filtered : I.search;
  const zoom = cut ? lerp(1.0, 1.18, E.inOutSine(prog(u, 33.5, 37.5))) : lerp(1.25, 1.9, E.inOutSine(prog(u, 28, 32.8)));
  const fx = cut ? 0.12 : P ? 0.0 : 0.1, fy = cut ? 0.25 : 0.0;
  const slide = (1 - t) * W * 0.1;
  if (P) {
    const w = W * 0.86, b = { x: (W - w) / 2 + slide, y: H * 0.38, w, h: w * 1.12 };
    card(ctx, b, (sc) => cover(ctx, img, sc.x, sc.y, sc.w, sc.h, { fx, fy, zoom: zoom * 1.05 }));
  } else {
    const b = featureBox(); b.x += slide;
    browser(ctx, b, (sc) => cover(ctx, img, sc.x, sc.y, sc.w, sc.h, { fx, fy, zoom }), cut ? 'aura.store/shop?category=jackets' : 'aura.store');
  }
  grain(ctx, u, 0.1);
}

// ---------------------------------------------------------------- S5 piece to bag (38-48)
function sBag(ctx, u, I) {
  sky(ctx);
  featureTitle(ctx, u, 38.2, '03 · Piece to bag', 'Piece\nto bag', 'Sizes with live stock, a size guide, the bag drawer and a server-priced checkout.', 47.2);
  const enter = springU(u, 37.4, SPRING.snappy);
  const zoom = lerp(1.0, 1.22, E.inOutSine(prog(u, 38.5, 41.8)));
  const reveal = springU(u, 43, SPRING.snappy);
  const paint = (sc) => {
    cover(ctx, I.product, sc.x, sc.y, sc.w, sc.h, { fx: 0.92, fy: 0.55, zoom });
    if (reveal > 0) { // the bag drawer slides in from the right over the page
      ctx.save(); ctx.beginPath(); ctx.rect(sc.x + sc.w * (1 - reveal), sc.y, sc.w * reveal + 1, sc.h); ctx.clip();
      cover(ctx, I.bag, sc.x, sc.y, sc.w, sc.h, { fx: 0.92, fy: 0.55, zoom });
      ctx.restore();
    }
    const click = prog(u, 42, 42.8);
    const cx = sc.x + sc.w * kf(u, [[39, 0.42], [41.6, 0.735]]), cy = sc.y + sc.h * kf(u, [[39, 0.4], [41.6, 0.585]]);
    cursor(ctx, cx, cy, click > 0 && click < 1 ? click : 0, 1 - prog(u, 43, 43.6));
  };
  if (P) {
    const w = W * 0.86, b = { x: (W - w) / 2, y: H * 0.38 + (1 - enter) * H * 0.1, w, h: w * 1.12 };
    card(ctx, b, paint);
  } else {
    const b = featureBox(); b.y += (1 - enter) * H * 0.12;
    browser(ctx, b, paint, 'aura.store/product/afterdark-leather-jacket');
  }
  grain(ctx, u, 0.1);
}

// ---------------------------------------------------------------- S6 the Command Center (48-58)
function sAdmin(ctx, u, I) {
  sky(ctx, 0.7);
  featureTitle(ctx, u, 48.2, '04 · The Command Center', 'Run the\nwhole store', 'Revenue, orders, inventory alerts, customers, promotions and an analyst assistant.', 57.4);
  const pillA = E.outCubic(prog(u, 49.5, 50.2));
  if (P) {
    pill(ctx, 'DEMO DATA', W / 2 - 80, S.y + 520, 18, pillA);
    const lift1 = springU(u, 49.5, SPRING.gentle), lift2 = springU(u, 52, SPRING.gentle), lift3 = springU(u, 47.4, SPRING.gentle);
    const w = W * 0.88, x = (W - w) / 2;
    card(ctx, { x, y: H * 0.37 + (1 - lift3) * 200, w, h: w * (260 / 2196) }, (b) => ctx.drawImage(I.kpis, b.x, b.y, b.w, b.h), lift3);
    card(ctx, { x, y: H * 0.46 + (1 - lift1) * 240, w, h: w * (900 / 1438) }, (b) => ctx.drawImage(I.revenue, b.x, b.y, b.w, b.h), lift1);
    const aw = w * 0.62; card(ctx, { x: x + w - aw, y: H * 0.62 + (1 - lift2) * 260, w: aw, h: aw * (1280 / 800) * 0.62 }, (b) => crop(ctx, I.analyst, [0, 0, 800, 1280 * 0.62], b.x, b.y, b.w, b.h), lift2);
  } else {
    if (!SQ) pill(ctx, 'DEMO DATA', S.x, H * 0.76, 15, pillA); else pill(ctx, 'DEMO DATA', W - S.x - 150, S.y + 30, 14, pillA);
    const enter = springU(u, 47.2, SPRING.gentle);
    const b = featureBox(); b.y += (1 - enter) * H * 0.14;
    const push = E.inOutSine(prog(u, 50, 57.5));
    device(ctx, b, (sc) => cover(ctx, I.admin, sc.x, sc.y, sc.w, sc.h, { fx: 0.5, fy: 0.2, zoom: 1 + push * 0.06 }), { radius: 0.018, inset: 0.012 });
    // real panels lift out of the screen in depth
    const k1 = springU(u, 52, SPRING.gentle), k2 = springU(u, 54, SPRING.gentle);
    if (k1 > 0) {
      const w = b.w * lerp(0.8, 0.86, k1), h = w * (260 / 2196);
      card(ctx, { x: b.x + b.w * 0.12 - (k1 * b.w * 0.06), y: b.y + b.h * 0.2 - k1 * b.h * 0.26, w, h }, (c) => ctx.drawImage(I.kpis, c.x, c.y, c.w, c.h), k1);
    }
    if (k2 > 0) {
      const w = b.w * lerp(0.5, 0.58, k2), h = w * (900 / 1438);
      card(ctx, { x: b.x + b.w * 0.18 + k2 * b.w * 0.36, y: b.y + b.h * 0.4 + k2 * b.h * 0.18, w, h }, (c) => ctx.drawImage(I.revenue, c.x, c.y, c.w, c.h), k2);
    }
  }
  grain(ctx, u, 0.1);
}

// ---------------------------------------------------------------- S7 montage (58-72)
const MONTAGE = [['analytics', 'Analytics'], ['inventory', 'Inventory'], ['orders', 'Orders'], ['order', 'Order detail'], ['customers', 'Customers'], ['promotions', 'Promotions'], ['editor', 'Product editor']];
function sMontage(ctx, u, I) {
  sky(ctx, 0.6);
  const i = clamp(Math.floor((u - 58) / 2), 0, MONTAGE.length - 1);
  const [key, name] = MONTAGE[i];
  const u0 = 58 + i * 2, k = springU(u, u0 - 0.6, SPRING.snappy), dir = i % 2 ? -1 : 1;
  const zoom = lerp(1.0, 1.05, prog(u, u0, u0 + 2));
  if (P) {
    const w = W * 0.9, b = { x: (W - w) / 2 + (1 - k) * dir * W * 0.06, y: H * 0.26, w, h: w * 1.3 };
    card(ctx, b, (sc) => cover(ctx, I[key], sc.x, sc.y, sc.w, sc.h, { fx: 0.32, fy: 0.15, zoom }));
    label(ctx, u, `${String(i + 5).padStart(2, '0')} · ${name}`, W / 2, b.y - 50, 24, u0, { align: 'center' });
    pill(ctx, 'DEMO DATA', W / 2 - 75, b.y - 110, 18, 1);
  } else {
    const w = SQ ? W * 0.9 : W * 0.84, b = { x: (W - w) / 2 + (1 - k) * dir * W * 0.05, y: SQ ? H * 0.2 : H * 0.12, w, h: w * 0.625 };
    device(ctx, b, (sc) => cover(ctx, I[key], sc.x, sc.y, sc.w, sc.h, { fx: SQ ? 0.3 : 0.5, fy: 0.2, zoom }), { radius: 0.014, inset: 0.01 });
    label(ctx, u, `${String(i + 5).padStart(2, '0')} · ${name}`, b.x, b.y - (SQ ? 30 : 26), SQ ? 18 : 17, u0);
    pill(ctx, 'DEMO DATA', b.x + b.w - (SQ ? 140 : 130), b.y - (SQ ? 30 : 26), SQ ? 13 : 12, 1);
  }
  grain(ctx, u, 0.1);
}

// ---------------------------------------------------------------- S8 the stack (72-82)
const STACK = [['React 18', 'Interface'], ['Vite 5', 'Build, split routes'], ['Motion', 'Animation'], ['TanStack Query', 'Server state'], ['React Router 6', 'Routes'], ['PHP 8.2', 'JSON API, CSRF'], ['MariaDB', 'Orders, stock, analytics'], ['PHPMailer', 'Email codes'], ['FastAPI + Groq', 'Assistant service']];
function sStack(ctx, u) {
  fill(ctx, C.night); ctx.save(); ctx.globalAlpha = 0.75; sky(ctx, 0.5); ctx.restore();
  const out = E.inCubic(prog(u, 81.2, 82));
  ctx.save(); ctx.globalAlpha = 1 - out;
  const hs = pick({ '16x9': 60, '9x16': 72, '1x1': 50 });
  label(ctx, u, '05 · How it is built', P ? W / 2 : S.x, pick({ '16x9': H * 0.14, '9x16': S.y + 40, '1x1': S.y + 20 }), pick({ '16x9': 18, '9x16': 24, '1x1': 17 }), 71.4, { align: P ? 'center' : 'left' });
  title(ctx, u, 'THE STACK', P ? W / 2 : S.x, pick({ '16x9': H * 0.14 + 80, '9x16': S.y + 140, '1x1': S.y + 100 }), hs, 71.5, { align: P ? 'center' : 'left' });
  const cols = P ? 1 : 3, rows = Math.ceil(STACK.length / cols);
  const gx = P ? S.x : S.x, gy = pick({ '16x9': H * 0.36, '9x16': S.y + 230, '1x1': H * 0.34 });
  const cw = (P ? W - 2 * S.x : W - 2 * S.x) / cols, ch = pick({ '16x9': 170, '9x16': 118, '1x1': 200 });
  STACK.forEach(([name, job], i) => {
    const c = i % cols, r = Math.floor(i / cols), u0 = 72.5 + i;
    const k = springU(u, u0, SPRING.snappy); if (k <= 0) return;
    const x = gx + c * cw, y = gy + r * ch + (1 - k) * 40;
    ctx.save(); ctx.globalAlpha *= clamp(k * 1.3);
    rrect(ctx, x + 6, y, cw - 12, ch - 14, 14); ctx.fillStyle = 'rgba(6,14,18,0.62)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 1.2; ctx.stroke();
    const ns = pick({ '16x9': 40, '9x16': 40, '1x1': 32 });
    ctx.save(); ctx.translate(x + 30, y + ch * (P ? 0.5 : 0.48)); ctx.font = WIDE(ns, 800); ctx.fillStyle = silver(ctx, ns); ctx.textAlign = 'left'; ctx.fillText(name.toUpperCase(), 0, 0); ctx.restore();
    text(ctx, job.toUpperCase(), P ? x + cw - 34 : x + 32, P ? y + ch * 0.5 : y + ch * 0.78, MONO(pick({ '16x9': 14, '9x16': 17, '1x1': 13 })), C.dim, P ? 'right' : 'left', 2.2);
    ctx.restore();
  });
  ctx.restore();
  vignette(ctx, 0.5); grain(ctx, u, 0.12);
}

// ---------------------------------------------------------------- S9 every screen (82-92)
function sScreens(ctx, u, I) {
  sky(ctx);
  const ts = pick({ '16x9': 54, '9x16': 70, '1x1': 46 });
  label(ctx, u, '06 · Responsive', P ? W / 2 : S.x, pick({ '16x9': H * 0.12, '9x16': S.y + 40, '1x1': S.y + 20 }), pick({ '16x9': 18, '9x16': 24, '1x1': 17 }), 82.2, { align: P ? 'center' : 'left' });
  title(ctx, u, 'EVERY SCREEN', P ? W / 2 : S.x, pick({ '16x9': H * 0.12 + 74, '9x16': S.y + 140, '1x1': S.y + 90 }), ts, 81.5, { align: P ? 'center' : 'left' });
  // desktop → tablet → phone: the frame chases each shape on a spring
  const D = P ? { x: S.x, y: H * 0.36, w: W - 2 * S.x, h: (W - 2 * S.x) * 0.625 } : SQ ? { x: W * 0.08, y: H * 0.3, w: W * 0.84, h: W * 0.84 * 0.625 } : { x: W * 0.2, y: H * 0.26, w: W * 0.6, h: W * 0.6 * 0.625 };
  const th = P ? H * 0.5 : SQ ? H * 0.6 : H * 0.66, tw = th * (1640 / 2360) * 1.0;
  const T = { x: W / 2 - tw / 2, y: P ? H * 0.32 : SQ ? H * 0.3 : H * 0.25, w: tw, h: th };
  const ph = P ? H * 0.5 : SQ ? H * 0.6 : H * 0.66, pw = ph / 2.164;
  const Ph = { x: W / 2 - pw / 2, y: T.y, w: pw, h: ph };
  const [x, y, w, h, r] = springKeys(u, [[81.4, [D.x, D.y + H * 0.2, D.w, D.h, 0.016]], [81.5, [D.x, D.y, D.w, D.h, 0.016]], [85, [T.x, T.y, T.w, T.h, 0.06]], [88, [Ph.x, Ph.y, Ph.w, Ph.h, 0.14]]], SPRING.gentle);
  const flyOut = E.inBack(prog(u, 91.2, 92), 1.6) * H * 1.2;
  const a1 = 1 - clamp((u - 84.85) / 0.3), a3 = clamp((u - 87.85) / 0.3), a2 = 1 - a1 - a3;
  device(ctx, { x, y: y - flyOut, w, h }, (sc) => {
    if (a1 > 0) { ctx.globalAlpha = 1; cover(ctx, I.hero, sc.x, sc.y, sc.w, sc.h, { fx: 0.5, fy: 0.3 }); }
    if (a2 > 0) { ctx.save(); ctx.globalAlpha = clamp(a2 + (a3 > 0 ? a3 : 0)); cover(ctx, I.tHero, sc.x, sc.y, sc.w, sc.h, { fx: 0.5, fy: 0.2 }); ctx.restore(); }
    if (a3 > 0) { ctx.save(); ctx.globalAlpha = a3; cover(ctx, I.mHero, sc.x, sc.y, sc.w, sc.h, { fx: 0.5, fy: 0.2 }); ctx.restore(); }
  }, { radius: r, inset: lerp(0.012, 0.035, clamp((r - 0.016) / 0.124)) });
  const names = ['Desktop', 'Tablet', 'Phone'], idx = u < 85 ? 0 : u < 88 ? 1 : 2;
  label(ctx, u, names[idx], W / 2, P ? H * 0.89 : H * 0.95, pick({ '16x9': 16, '9x16': 24, '1x1': 16 }), [82.4, 85, 88][idx], { align: 'center' });
  grain(ctx, u, 0.1);
}

// ---------------------------------------------------------------- S10 final hero (92-98)
function sFinal(ctx, u, I) {
  sky(ctx);
  const t = prog(u, 92, 98);
  // the red word, the angel rising out of the peaks, clouds closing in: the site's own hero
  const wy = pick({ '16x9': H * 0.66, '9x16': H * 0.62, '1x1': H * 0.66 });
  const wa = E.outCubic(prog(u, 92.5, 94));
  ctx.save(); ctx.globalAlpha = wa; ctx.drawImage(WORD, W / 2 - WORD.width / 2, wy - WORD.height * 0.62); ctx.restore();
  const ah = pick({ '16x9': H * 0.56, '9x16': H * 0.42, '1x1': H * 0.52 });
  const rise = springU(u, 92, SPRING.gentle);
  const aw = ah * (I.angel.width / I.angel.height);
  ctx.drawImage(I.angelGrade, W / 2 - aw / 2, H - ah * 0.98 + (1 - rise) * ah * 0.5 - t * 20, aw, ah);
  const mw = W * pick({ '16x9': 0.48, '9x16': 1.0, '1x1': 0.7 }), mh = mw * (I.mtnA.height / I.mtnA.width);
  ctx.drawImage(I.mtnA, -mw * 0.12, H - mh * 0.92, mw, mh);
  ctx.save(); ctx.translate(W, 0); ctx.scale(-1, 1); ctx.drawImage(I.mtnA, -mw * 0.16, H - mh * 0.95, mw, mh); ctx.restore();
  const cw = W * pick({ '16x9': 0.3, '9x16': 0.62, '1x1': 0.44 });
  ctx.drawImage(I.cloudA, lerp(-cw * 0.4, W * 0.08, t), H - mh * 0.95 - cw * 0.2, cw, cw * (I.cloudA.height / I.cloudA.width));
  ctx.drawImage(I.cloudB, lerp(W - cw * 0.5, W - cw * 1.08, t), H - mh * 0.9 - cw * 0.25, cw, cw * (I.cloudB.height / I.cloudB.width));
  // the garments drift past, as in the hero
  const gh = pick({ '16x9': 120, '9x16': 130, '1x1': 110 }), gy = pick({ '16x9': H * 0.36, '9x16': H * 0.36, '1x1': H * 0.38 }), gap = gh * 1.25;
  const drift = (u - 92) * gh * 0.55;
  I.garments.forEach((g, i) => {
    const gw = gh * (g.width / g.height), x = ((i * gap - drift) % (I.garments.length * gap) + I.garments.length * gap) % (I.garments.length * gap) - gap;
    const ga = E.outCubic(prog(u, 92.6 + i * 0.12, 93.6 + i * 0.12));
    if (ga <= 0) return;
    ctx.save(); ctx.globalAlpha = ga; ctx.drawImage(g, x, gy - gh + (1 - ga) * 30, gw, gh); ctx.restore();
  });
  const ts = pick({ '16x9': 104, '9x16': 112, '1x1': 92 });
  title(ctx, u, P ? 'AURA' : 'RESTLESS AURA', W / 2, pick({ '16x9': H * 0.17, '9x16': S.y + 90, '1x1': H * 0.16 }), P ? ts * 1.1 : ts, 93, { align: 'center' });
  if (P) title(ctx, u, 'STORE', W / 2, S.y + 90 + ts * 1.15, ts * 1.1, 93.5, { align: 'center' });
  // fade into the end card
  const f = prog(u, 97.4, 98);
  if (f > 0) { ctx.fillStyle = `rgba(3,6,8,${f})`; ctx.fillRect(0, 0, W, H); }
  grain(ctx, u, 0.12);
}

// ---------------------------------------------------------------- S11 end card (98-104)
function sEnd(ctx, u) {
  fill(ctx, C.night); ctx.save(); ctx.globalAlpha = 0.85; sky(ctx, 0.8); ctx.restore();
  const size = pick({ '16x9': 150, '9x16': 150, '1x1': 128 });
  const cy = pick({ '16x9': H * 0.47, '9x16': H * 0.42, '1x1': H * 0.44 });
  if (P || SQ) {
    title(ctx, u, 'AURA', W / 2, cy - size * 0.55, size, 97.6, { align: 'center' });
    title(ctx, u, 'STORE', W / 2, cy + size * 0.5, size, 97.9, { align: 'center' });
  } else {
    title(ctx, u, 'AURA', W / 2 - size * 0.2, cy, size, 97.6, { align: 'right' });
    title(ctx, u, 'STORE', W / 2 + size * 0.2, cy, size, 97.9, { align: 'left' });
  }
  const base = cy + size * (P || SQ ? 1.25 : 0.75);
  body(ctx, u, 'A streetwear store and its Command Center.', W / 2, base, pick({ '16x9': 28, '9x16': 34, '1x1': 28 }), 99, { align: 'center' });
  const ms = pick({ '16x9': 16, '9x16': 20, '1x1': 15 });
  const p1 = E.outCubic(prog(u, 99.4, 100.2)), p2 = E.outCubic(prog(u, 99.8, 100.6));
  ctx.save(); ctx.globalAlpha = p1; text(ctx, 'BUILT WITH REACT · VITE · MOTION · PHP 8.2 · MARIADB', W / 2, base + ms * 4.2, MONO(ms), C.dim, 'center', ms * 0.16); ctx.restore();
  ctx.save(); ctx.globalAlpha = p2;
  ctx.beginPath(); ctx.arc(W / 2 - layout(ctx, 'MOUHIB HAMZAOUI · GITHUB.COM/HMMOUHIB', MONO(ms), ms * 0.16).width / 2 - ms, base + ms * 7.0 - ms * 0.34, ms * 0.3, 0, M.TAU); ctx.fillStyle = C.red; ctx.fill();
  text(ctx, 'MOUHIB HAMZAOUI · GITHUB.COM/HMMOUHIB', W / 2, base + ms * 7.0, MONO(ms), 'rgba(255,255,255,0.82)', 'center', ms * 0.16);
  ctx.restore();
  vignette(ctx, 0.55); grain(ctx, u, 0.12);
}

// ---------------------------------------------------------------- film
const G = ['afterdark-leather-jacket', 'eclipse-contrast-vest', 'aura-core-drip-tee', 'monolith-cloud-puffer', 'afterdark-smoke-tee', 'eclipse-nightbloom-polo', 'monolith-crease-track-pant', 'monolith-mock-neck-knit', 'afterdark-signal-hoodie'];
const IMAGES = {
  hero: 'assets/shots/01-home-hero.webp', mHero: 'assets/mobile/01-home-hero.webp', tHero: 'assets/tablet/01-home-hero.webp',
  homeScroll: 'assets/film/home-full.webp', phoneScroll: 'assets/film/phone-home-full.webp',
  search: 'assets/film/search-typed.webp', filtered: 'assets/film/shop-filtered.webp',
  product: 'assets/shots/06-product.webp', bag: 'assets/shots/07-bag.webp',
  admin: 'assets/shots/20-admin-overview.webp', kpis: 'assets/parts/admin-kpis.webp', revenue: 'assets/parts/admin-revenue.webp', analyst: 'assets/parts/assistant-analyst.webp',
  analytics: 'assets/shots/21-admin-analytics.webp', inventory: 'assets/shots/26-admin-inventory.webp', orders: 'assets/shots/24-admin-orders.webp', order: 'assets/shots/25-admin-order.webp',
  customers: 'assets/shots/27-admin-customers.webp', promotions: 'assets/shots/28-admin-promotions.webp', editor: 'assets/shots/23-admin-product-editor.webp',
  angel: 'assets/art/angel.webp', cloudA: 'assets/art/cloud-a.webp', cloudB: 'assets/art/cloud-b.webp', mtnA: 'assets/art/mountain-a-band.webp',
  ...Object.fromEntries(G.map((g, i) => [`g${i}`, `assets/garments/${g}.webp`])),
};

M.film({
  fonts: [WIDE(100, 820), WIDE(100, 900), BODY(40), MONO(20)],
  images: IMAGES,
  hits: HITS,
  samples: 3,
  init: async (ctx, I) => {
    init();
    I.garments = G.map((_, i) => I[`g${i}`]).filter(Boolean);
    // the angel graded once, as the site grades it
    const a = document.createElement('canvas'); a.width = I.angel.width; a.height = I.angel.height;
    const ac = a.getContext('2d'); ac.filter = 'saturate(0.55) brightness(0.92) contrast(1.08)'; ac.drawImage(I.angel, 0, 0); I.angelGrade = a;
    // (the screenshots in assets/ are pre-scaled on disk to the largest size they are drawn at)
  },
  draw(ctx, u, t, I) {
    if (u < 8) sHook(ctx, u);
    else if (u < 16) sHero(ctx, u, I);
    else if (u < 28) sStore(ctx, u, I);
    else if (u < 38) sFind(ctx, u, I);
    else if (u < 48) sBag(ctx, u, I);
    else if (u < 58) sAdmin(ctx, u, I);
    else if (u < 72) sMontage(ctx, u, I);
    else if (u < 82) sStack(ctx, u);
    else if (u < 92) sScreens(ctx, u, I);
    else if (u < 98) sFinal(ctx, u, I);
    else sEnd(ctx, u);
  },
});
