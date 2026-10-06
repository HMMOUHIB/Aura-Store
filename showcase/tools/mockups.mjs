// The marketing still system: mockups, posters, social formats and diagrams, all composed from the real
// screenshots in showcase/screenshots and the site's own art (sky, peaks, angel, clouds, the hero's garments).
// Run capture.mjs and parts.mjs first. Output: showcase/{mockups,posters,social,diagrams}.
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { launch, render, shot, url, ROOT, SHOTS } from './brand.mjs';

const OUT = path.join(ROOT, 'showcase');
const part = (n) => url(path.join(SHOTS, 'parts', `${n}.webp`));
const film = (n) => url(path.join(SHOTS, 'film', `${n}.webp`));
const art = (n) => url(path.join(ROOT, 'public/images/swag', `${n}.webp`));
const garment = (n) => url(path.join(ROOT, 'public/images/products/garments', `${n}.webp`));
const browser = await launch();
const only = process.env.ONLY ? new Set(process.env.ONLY.split(',')) : null;
const want = (group) => !only || only.has(group);

async function save(html, w, h, file, { scale = 2, quality = 88 } = {}) {
  const buf = await render(browser, `<style>${EXTRA}</style>${html}`, w, h, scale);
  const out = path.join(OUT, file);
  await fs.mkdir(path.dirname(out), { recursive: true });
  if (out.endsWith('.png')) await sharp(buf).png({ compressionLevel: 9 }).toFile(out);
  else if (out.endsWith('.jpg')) await sharp(buf).jpeg({ quality: 90, mozjpeg: true }).toFile(out);
  else await sharp(buf).webp({ quality }).toFile(out);
  console.log(file);
}

// ── shared pieces ───────────────────────────────────────────
const EXTRA = `
.stage { position: absolute; inset: 0; perspective: 2600px; }
.screen-shine { position: relative; }
.screen-shine::after { content: ''; position: absolute; inset: 0; pointer-events: none;
  background: linear-gradient(115deg, rgba(255,255,255,.10) 0%, rgba(255,255,255,.03) 28%, transparent 46%); }
.tablet { position: relative; border-radius: 34px; padding: 16px; background: linear-gradient(160deg, #262e33, #0b0e10); border: 1px solid rgba(255,255,255,.14); box-shadow: 0 60px 100px -40px rgba(0,0,0,.9); }
.tablet img { display: block; width: 100%; border-radius: 20px; }
.floor { position: absolute; left: 50%; transform: translateX(-50%); border-radius: 50%; background: radial-gradient(closest-side, rgba(0,0,0,.65), transparent); filter: blur(6px); }
.label { font-family: 'Mono', monospace; font-size: 12px; letter-spacing: .18em; text-transform: uppercase; color: rgba(255,255,255,.66); }
.demo { display: inline-block; padding: 4px 9px; border: 1px solid rgba(255,255,255,.28); border-radius: 999px; font-family: 'Mono', monospace; font-size: 10px; letter-spacing: .14em; color: rgba(255,255,255,.7); }
.gar { position: absolute; filter: drop-shadow(0 18px 18px rgba(0,0,0,.5)); }
.word { position: absolute; left: 0; right: 0; text-align: center; font-weight: 900; font-stretch: 125%; text-transform: uppercase; color: #ff2020;
  text-shadow: 0 0 18px rgba(255,30,30,.55), 0 0 60px rgba(255,20,20,.35); letter-spacing: -.01em; line-height: .8; }
`;
const browserFrame = (img, addr) => `<div class="browser"><div class="bar"><i></i><i></i><i></i><div class="addr">${addr}</div></div><div class="screen-shine"><img src="${img}"></div></div>`;
const laptop = (img) => `<div class="laptop"><div class="lid"><div class="screen-shine"><img src="${img}"></div></div><div class="base"></div></div>`;
const phone = (img) => `<div class="phone"><div class="screen-shine" style="border-radius:41px;overflow:hidden"><img src="${img}"></div></div>`;
const tablet = (img) => `<div class="tablet"><div class="screen-shine" style="border-radius:20px;overflow:hidden"><img src="${img}"></div></div>`;
const sky = `<div class="sky"></div>`;
const peaks = (o = 0.4) => `<img src="${art('mountain-b-band')}" style="position:absolute;left:50%;bottom:0;width:130%;transform:translateX(-50%);opacity:${o};filter:brightness(.7)">`;
const peaksFront = (w) => `<img src="${art('mountain-a-band')}" style="position:absolute;left:-${w * 0.06}px;bottom:-${w * 0.01}px;width:${w * 0.48}px;opacity:.9;filter:brightness(.85)">
  <img src="${art('mountain-a-band')}" style="position:absolute;right:-${w * 0.08}px;bottom:-${w * 0.015}px;width:${w * 0.44}px;transform:scaleX(-1);opacity:.9;filter:brightness(.85)">`;
const angel = (x, y, h) => `<img src="${art('angel')}" style="position:absolute;left:${x}px;top:${y}px;height:${h}px;filter:saturate(.55) brightness(.92) contrast(1.08) drop-shadow(0 0 40px rgba(120,190,210,.25))">`;
const cloud = (n, x, y, w, o = 1) => `<img src="${art('cloud-' + n)}" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;opacity:${o}">`;
const floor = (y, w, h) => `<div class="floor" style="top:${y}px;width:${w}px;height:${h}px"></div>`;
const kicker = (t) => `<p class="mono"><span class="dot"></span>${t}</p>`;
const STACK = 'React 18 · Vite 5 · Motion · TanStack Query · PHP 8.2 · MariaDB · PHPMailer · FastAPI';
const GARMENTS = ['afterdark-leather-jacket', 'eclipse-contrast-vest', 'aura-core-drip-tee', 'monolith-cloud-puffer', 'afterdark-smoke-tee', 'eclipse-nightbloom-polo', 'monolith-crease-track-pant', 'monolith-mock-neck-knit', 'afterdark-signal-hoodie'];
const garmentRow = (x, y, h, gap, list = GARMENTS) => list.map((g, i) => `<img class="gar" src="${garment(g)}" style="left:${x + i * gap}px;top:${y}px;height:${h}px">`).join('');

// ── 01 hero desktop (also the README hero) ──────────────────
if (want('hero')) {
  const hero = (w, h) => `${sky}${peaks(0.35)}
  <div style="position:absolute;left:${w * 0.055}px;top:${h * 0.2}px;width:${w * 0.34}px">
    ${kicker('Case study · 2026')}
    <h1 class="wide silver" style="font-size:${w * 0.066}px;margin:${h * 0.03}px 0">Aura<br>Store</h1>
    <p style="font-size:${w * 0.0128}px;line-height:1.6;color:rgba(255,255,255,.8);max-width:31ch">A streetwear store and its Command Center, designed and built end to end: storefront, accounts, checkout, analytics and an AI assistant.</p>
    <p class="label" style="margin-top:${h * 0.05}px;font-size:${w * 0.0066}px;line-height:1.9">${STACK}</p>
  </div>
  <div class="stage">
    ${floor(h * 0.86, w * 0.5, h * 0.06)}
    <div style="position:absolute;left:${w * 0.43}px;top:${h * 0.13}px;width:${w * 0.53}px;transform:rotateY(-13deg) rotateX(5deg);transform-origin:left center;filter:drop-shadow(0 50px 70px rgba(0,0,0,.6))">${browserFrame(shot('01-home-hero'), 'aura.store')}</div>
    <div style="position:absolute;left:${w * 0.83}px;top:${h * 0.43}px;width:${w * 0.13}px;transform:rotateY(-8deg)">${phone(shot('01-home-hero', 'mobile'))}</div>
  </div>`;
  await save(hero(1920, 1080), 1920, 1080, 'mockups/desktop/hero-desktop.webp', { scale: 1.5 });
  await save(hero(1600, 900), 1600, 900, 'mockups/desktop/readme-hero.webp', { scale: 1.25 });
}

// ── 02 browser frames (README, GitHub, LinkedIn) ────────────
if (want('browser')) {
  for (const [name, title, addr] of [
    ['01-home-hero', 'Storefront', 'aura.store'],
    ['04-shop', 'Shop · filters and search', 'aura.store/shop'],
    ['06-product', 'Product page', 'aura.store/product/afterdark-leather-jacket'],
    ['07-bag', 'Bag drawer', 'aura.store/product/afterdark-leather-jacket'],
    ['20-admin-overview', 'Command Center · demo data', 'aura.store/admin'],
    ['21-admin-analytics', 'Analytics · demo data', 'aura.store/admin/analytics'],
    ['26-admin-inventory', 'Inventory · demo data', 'aura.store/admin/inventory'],
    ['29-admin-analyst', 'Analyst assistant · demo data', 'aura.store/admin'],
  ]) {
    await save(`${sky}${peaks(0.28)}
      <p class="mono" style="position:absolute;left:90px;top:48px"><span class="dot"></span>${title}</p>
      ${floor(930, 1300, 60)}
      <div style="position:absolute;left:90px;right:90px;top:96px;filter:drop-shadow(0 40px 60px rgba(0,0,0,.55))">${browserFrame(shot(name), addr)}</div>`,
    1600, 1000, `mockups/browser/browser-${name.replace(/^\d+-/, '')}.webp`);
  }
}

// ── 03 laptops ───────────────────────────────────────────────
if (want('laptop')) {
  for (const [name, label, file] of [['20-admin-overview', 'Aura Command Center · overview · demo data', 'laptop-command-center'], ['01-home-hero', 'Storefront · home', 'laptop-storefront']]) {
    await save(`${sky}${peaks(0.4)}
      <div class="stage">
        ${floor(880, 1250, 70)}
        <div style="position:absolute;left:50%;top:86px;width:1180px;margin-left:-590px;transform:rotateX(9deg);transform-origin:center bottom">${laptop(shot(name))}</div>
      </div>
      <p class="mono" style="position:absolute;left:0;right:0;bottom:40px;text-align:center"><span class="dot"></span>${label}</p>`,
    1600, 1000, `mockups/laptop/${file}.webp`);
  }
}

// ── 04 phones ───────────────────────────────────────────────
if (want('mobile')) {
  await save(`${sky}${peaks(0.45)}
    <div style="position:absolute;left:50%;top:80px;display:flex;gap:56px;transform:translateX(-50%)">
      <div style="width:320px;margin-top:80px">${phone(shot('04-product', 'mobile'))}</div>
      <div style="width:350px">${phone(shot('01-home-hero', 'mobile'))}</div>
      <div style="width:320px;margin-top:80px">${phone(shot('05-assistant', 'mobile'))}</div>
    </div>
    <p class="mono" style="position:absolute;left:0;right:0;bottom:40px;text-align:center"><span class="dot"></span>Responsive · product, home, assistant</p>`,
  1600, 1000, 'mockups/mobile/mobile-trio.webp');
  await save(`${sky}${cloud('a', -80, 420, 520, 0.9)}${cloud('b', 1180, 360, 520, 0.9)}${peaksFront(1600)}
    <div class="stage">
      <div style="position:absolute;left:520px;top:70px;width:300px;transform:rotateY(18deg) rotateZ(-3deg)">${phone(shot('01-home-hero', 'mobile'))}</div>
      <div style="position:absolute;left:800px;top:130px;width:300px;transform:rotateY(-18deg) rotateZ(3deg)">${phone(shot('02-home-featured', 'mobile'))}</div>
    </div>`, 1600, 1000, 'mockups/mobile/mobile-pair.webp');
}

// ── 05 multi-device flagship ────────────────────────────────
if (want('multi')) {
  const multi = (w, h) => `${sky}${peaks(0.4)}
    <div class="stage">
      ${floor(h * 0.9, w * 0.78, h * 0.07)}
      <div style="position:absolute;left:${w * 0.2}px;top:${h * 0.08}px;width:${w * 0.6}px;transform:rotateX(6deg);transform-origin:center bottom">${laptop(shot('01-home-hero'))}</div>
      <div style="position:absolute;left:${w * 0.045}px;top:${h * 0.36}px;width:${w * 0.25}px;transform:rotateY(14deg)">${tablet(shot('02-shop', 'tablet'))}</div>
      <div style="position:absolute;left:${w * 0.79}px;top:${h * 0.38}px;width:${w * 0.15}px;transform:rotateY(-14deg)">${phone(shot('04-product', 'mobile'))}</div>
    </div>
    <p class="mono" style="position:absolute;left:0;right:0;bottom:${h * 0.035}px;text-align:center"><span class="dot"></span>One store · desktop, tablet, phone</p>`;
  await save(multi(1920, 1080), 1920, 1080, 'mockups/multi-device/multi-device.webp', { scale: 1.5 });
}

// ── 06 floating UI (every panel is a real capture) ──────────
if (want('floating')) {
  await save(`${sky}${peaks(0.35)}
    <div class="stage">
      <div style="position:absolute;left:70px;top:110px;width:720px;transform:rotateY(14deg) rotateX(4deg)" class="card"><img src="${part('admin-revenue')}"></div>
      <div style="position:absolute;left:90px;top:620px;width:760px;transform:rotateY(14deg) rotateX(4deg)" class="card"><img src="${part('admin-kpis')}"></div>
      <div style="position:absolute;left:860px;top:90px;width:340px;transform:rotateY(-12deg)" class="card"><img src="${part('assistant-analyst')}"></div>
      <div style="position:absolute;left:1240px;top:150px;width:300px;transform:rotateY(-14deg)" class="card"><img src="${part('admin-funnel')}"></div>
    </div>
    <p class="mono" style="position:absolute;left:70px;top:44px"><span class="dot"></span>Command Center · real panels · demo data</p>`, 1600, 1000, 'mockups/floating/floating-command-center.webp');
  await save(`${sky}${peaks(0.35)}
    <div class="stage">
      <div style="position:absolute;left:80px;top:120px;width:330px;transform:rotateY(14deg)" class="card"><img src="${part('tile-featured-1')}"></div>
      <div style="position:absolute;left:300px;top:420px;width:330px;transform:rotateY(14deg)" class="card"><img src="${part('tile-featured-2')}"></div>
      <div style="position:absolute;left:690px;top:90px;width:440px;transform:rotateY(-4deg)" class="card"><img src="${part('product-details')}"></div>
      <div style="position:absolute;left:1180px;top:130px;width:340px;transform:rotateY(-14deg)" class="card"><img src="${part('assistant-store')}"></div>
      <div style="position:absolute;left:1150px;top:640px;width:380px;transform:rotateY(-12deg)" class="card"><img src="${part('email-code')}"></div>
    </div>
    <p class="mono" style="position:absolute;left:80px;top:44px"><span class="dot"></span>Storefront · real components</p>`, 1600, 1000, 'mockups/floating/floating-storefront.webp');
}

// ── 07 detail shots ─────────────────────────────────────────
if (want('detail')) {
  // crops straight from the 2x captures: the hero's garment row, the product panel, the inventory alerts
  const crops = [
    ['01-home-hero', { left: 0, top: 560, width: 2880, height: 420 }, 'detail-hero-garments', 'Hero · the clothes alone, cut from the photographs'],
    ['06-product', { left: 1480, top: 120, width: 1300, height: 1080 }, 'detail-product-panel', 'Product page · sizes, stock, bag'],
    ['26-admin-inventory', { left: 300, top: 640, width: 2560, height: 560 }, 'detail-inventory-alerts', 'Inventory · stock alerts · demo data'],
  ];
  for (const [name, box, file, label] of crops) {
    const src = path.join(SHOTS, 'desktop', `${name}.webp`);
    const tmp = path.join(SHOTS, 'film', `.crop-${file}.png`);
    await sharp(src).extract(box).png().toFile(tmp);
    await save(`${sky}${peaks(0.3)}
      <p class="mono" style="position:absolute;left:80px;top:48px"><span class="dot"></span>${label}</p>
      <div style="position:absolute;left:80px;right:80px;top:110px;bottom:80px;display:grid;place-items:center">
        <div class="card" style="max-width:100%;max-height:100%"><img src="${url(tmp)}" style="max-height:780px;width:auto;max-width:1440px"></div>
      </div>`, 1600, 1000, `mockups/detail/${file}.webp`);
    await fs.rm(tmp, { force: true });
  }
}

// ── 08 posters (1080 × 1350) ────────────────────────────────
const posterFrame = (body, foot = 'Aura Store · 2026') => `${sky}${body}
  <p class="mono" style="position:absolute;left:72px;bottom:56px;font-size:12px">${foot}</p>
  <p class="mono" style="position:absolute;right:72px;bottom:56px;font-size:12px">Mouhib Hamzaoui</p>`;
const posters = {
  'poster-hero': posterFrame(`${cloud('a', -120, 760, 520)}${cloud('b', 700, 700, 520)}
    <p class="word" style="top:640px;font-size:150px">Eternal</p>
    ${angel(290, 600, 640)}${peaksFront(1080)}
    ${garmentRow(-30, 410, 150, 128)}
    <div style="position:absolute;left:0;right:0;top:120px;text-align:center">
      ${kicker('Case study')}
      <h1 class="wide silver" style="font-size:118px;margin-top:22px">Aura Store</h1>
      <p style="margin-top:22px;font-size:22px;color:rgba(255,255,255,.82)">Define your aura.</p>
    </div>`),
  'poster-storefront': posterFrame(`${peaks(0.4)}
    <div style="position:absolute;left:72px;top:110px">${kicker('01 · The storefront')}<h1 class="wide silver" style="font-size:72px;margin-top:20px;line-height:.95">Cinematic<br>by default</h1>
      <p style="margin-top:22px;font-size:20px;line-height:1.55;color:rgba(255,255,255,.8);max-width:34ch">A scroll-driven hero, 12 pieces with clean cut-outs, filters, instant search, a bag drawer and checkout.</p></div>
    <div class="stage"><div style="position:absolute;left:72px;right:72px;top:560px;transform:rotateX(6deg);filter:drop-shadow(0 40px 60px rgba(0,0,0,.6))">${browserFrame(shot('03-home-featured'), 'aura.store')}</div></div>`),
  'poster-command-center': posterFrame(`${peaks(0.4)}
    <div style="position:absolute;left:72px;top:110px">${kicker('02 · The Command Center')}<h1 class="wide silver" style="font-size:72px;margin-top:20px;line-height:.95">Run the<br>whole store</h1>
      <p style="margin-top:22px;font-size:20px;line-height:1.55;color:rgba(255,255,255,.8);max-width:36ch">Revenue, orders, inventory alerts, customers, promotions and a product editor, for one manager.</p>
      <p style="margin-top:18px"><span class="demo">Figures shown are demo data</span></p></div>
    <div class="stage"><div style="position:absolute;left:60px;right:60px;top:600px;transform:rotateX(8deg)">${laptop(shot('20-admin-overview'))}</div></div>`),
  'poster-assistant': posterFrame(`${peaks(0.4)}
    <div style="position:absolute;left:72px;top:110px">${kicker('03 · Ask Aura Store')}<h1 class="wide silver" style="font-size:72px;margin-top:20px;line-height:.95">An assistant<br>on both sides</h1>
      <p style="margin-top:22px;font-size:20px;line-height:1.55;color:rgba(255,255,255,.8);max-width:36ch">Shoppers ask about sizes, stock and shipping. The manager asks about sales and stock. Both read the live store.</p></div>
    <div class="stage">
      <div style="position:absolute;left:80px;top:560px;width:430px;transform:rotateY(10deg)" class="card"><img src="${part('assistant-store')}"></div>
      <div style="position:absolute;left:560px;top:620px;width:430px;transform:rotateY(-10deg)" class="card"><img src="${part('assistant-analyst')}"></div>
    </div>`),
  'poster-tech': posterFrame(`${peaks(0.35)}
    <div style="position:absolute;left:72px;top:110px">${kicker('04 · How it is built')}<h1 class="wide silver" style="font-size:72px;margin-top:20px;line-height:.95">The stack</h1></div>
    <div style="position:absolute;left:72px;right:72px;top:330px;display:grid;grid-template-columns:1fr 1fr;gap:18px">
      ${[['React 18', 'Interface'], ['Vite 5', 'Build, code-split routes'], ['Motion', 'Animation, page transitions'], ['TanStack Query', 'Server state, caching'], ['React Router 6', 'Routes, scroll restoration'], ['PHP 8.2', 'JSON API, sessions, CSRF'], ['MariaDB', 'Orders, stock, analytics'], ['PHPMailer', 'Six-digit email codes'], ['FastAPI + Groq', 'The assistant service'], ['BiRefNet · SegFormer', 'Cut-outs for the catalog (offline)']]
        .map(([t, s]) => `<div style="padding:22px 24px;border-radius:14px;background:rgba(6,14,18,.62);border:1px solid rgba(255,255,255,.14)"><p class="wide silver" style="font-size:26px">${t}</p><p class="label" style="margin-top:10px;font-size:11px">${s}</p></div>`).join('')}
    </div>`),
  'poster-final': posterFrame(`${cloud('c', 560, 240, 560, 0.7)}${peaksFront(1080)}
    ${garmentRow(70, 640, 170, 220, ['afterdark-signal-hoodie', 'monolith-cloud-puffer', 'aura-core-drip-tee', 'afterdark-leather-jacket'])}
    <div style="position:absolute;left:72px;top:130px">${kicker('Designed &amp; developed')}
      <h1 class="wide silver" style="font-size:96px;margin-top:22px;line-height:.92">Aura<br>Store</h1>
      <p style="margin-top:26px;font-size:24px;color:rgba(255,255,255,.85)">by Mouhib Hamzaoui</p>
      <p class="label" style="margin-top:18px">github.com/HMMOUHIB</p></div>`),
};
if (want('posters')) for (const [name, html] of Object.entries(posters)) await save(html, 1080, 1350, `posters/${name}.webp`, { scale: 1.5 });

// ── 09 social kit ───────────────────────────────────────────
if (want('social')) {
  // Instagram: the posters as a carousel, plus a square
  let i = 1;
  for (const [name, html] of Object.entries(posters)) await save(html, 1080, 1350, `social/instagram/carousel-${String(i++).padStart(2, '0')}-${name.replace('poster-', '')}.jpg`, { scale: 1 });
  await save(`${sky}${peaks(0.4)}
    <div style="position:absolute;left:70px;top:70px">${kicker('Aura Store')}<h1 class="wide silver" style="font-size:54px;margin-top:16px;line-height:.95">One store.<br>Two sides.</h1></div>
    <div class="stage">
      <div style="position:absolute;left:60px;top:330px;width:560px;transform:rotateY(12deg);filter:drop-shadow(0 30px 40px rgba(0,0,0,.55))">${browserFrame(shot('01-home-hero'), 'aura.store')}</div>
      <div style="position:absolute;left:480px;top:560px;width:560px;transform:rotateY(-10deg);filter:drop-shadow(0 30px 40px rgba(0,0,0,.55))">${browserFrame(shot('20-admin-overview'), 'aura.store/admin')}</div>
    </div>
    <p class="mono" style="position:absolute;left:70px;bottom:50px;font-size:11px">Storefront + Command Center · admin figures are demo data</p>`, 1080, 1080, 'social/instagram/square-two-sides.jpg', { scale: 1 });

  // LinkedIn: feed image + a calmer portrait
  await save(`${sky}${peaks(0.35)}
    <div style="position:absolute;left:60px;top:150px;width:430px">${kicker('Case study')}<h1 class="wide silver" style="font-size:58px;margin:18px 0">Aura Store</h1>
      <p style="font-size:17px;line-height:1.55;color:rgba(255,255,255,.8)">A streetwear store and its Command Center, designed and built end to end.</p>
      <p class="label" style="margin-top:22px;font-size:10px;line-height:1.8">React · PHP 8.2 · MariaDB · FastAPI</p></div>
    <div class="stage">
      <div style="position:absolute;left:520px;top:70px;width:560px;transform:rotateX(6deg)">${laptop(shot('20-admin-overview'))}</div>
      <div style="position:absolute;left:1000px;top:250px;width:130px;transform:rotateY(-10deg)">${phone(shot('01-home-hero', 'mobile'))}</div>
    </div>`, 1200, 627, 'social/linkedin/feed-1200x627.jpg', { scale: 1 });
  await save(posters['poster-command-center'], 1080, 1350, 'social/linkedin/portrait-command-center.jpg', { scale: 1 });

  // vertical: TikTok / Reels cover and three stories
  const vertical = (body) => `${sky}${body}`;
  await save(vertical(`${cloud('a', -160, 1420, 620)}${cloud('b', 620, 1380, 620)}
    <p class="word" style="top:1300px;font-size:150px">Eternal</p>${angel(330, 1280, 620)}${peaksFront(1080)}
    <div style="position:absolute;left:0;right:0;top:150px;text-align:center">${kicker('I built this store')}
      <h1 class="wide silver" style="font-size:120px;margin-top:24px;line-height:.92">Aura<br>Store</h1></div>
    ${garmentRow(-20, 560, 150, 125)}
    <div style="position:absolute;left:50%;top:760px;width:250px;margin-left:-125px;transform:rotate(-4deg)">${phone(shot('01-home-hero', 'mobile'))}</div>`), 1080, 1920, 'social/tiktok/cover-1080x1920.jpg', { scale: 1 });
  await save(vertical(`${peaks(0.45)}
    <div style="position:absolute;left:0;right:0;top:150px;text-align:center">${kicker('Storefront')}<h1 class="wide silver" style="font-size:84px;margin-top:22px;line-height:.95">Only the<br>clothes</h1></div>
    ${garmentRow(-10, 620, 230, 200, GARMENTS.slice(0, 5))}${garmentRow(90, 900, 230, 200, GARMENTS.slice(5))}
    <div style="position:absolute;left:50%;top:1190px;width:420px;margin-left:-210px">${phone(shot('02-home-featured', 'mobile'))}</div>`), 1080, 1920, 'social/stories/story-01-storefront.jpg', { scale: 1 });
  await save(vertical(`${peaks(0.45)}
    <div style="position:absolute;left:0;right:0;top:150px;text-align:center">${kicker('Command Center')}<h1 class="wide silver" style="font-size:84px;margin-top:22px;line-height:.95">Run the<br>whole store</h1>
      <p style="margin-top:24px"><span class="demo">Demo data</span></p></div>
    <div class="stage">
      <div style="position:absolute;left:60px;right:60px;top:600px;transform:rotateY(10deg)" class="card"><img src="${part('admin-kpis')}"></div>
      <div style="position:absolute;left:60px;right:60px;top:860px;transform:rotateY(-8deg)" class="card"><img src="${part('admin-revenue')}"></div>
      <div style="position:absolute;left:300px;top:1380px;width:420px;transform:rotateY(8deg)" class="card"><img src="${part('assistant-analyst')}"></div>
    </div>`), 1080, 1920, 'social/stories/story-02-command-center.jpg', { scale: 1 });
  await save(vertical(`${cloud('c', 260, 820, 600, 0.8)}${peaksFront(1080)}
    <div style="position:absolute;left:0;right:0;top:420px;text-align:center">${kicker('Designed &amp; developed')}<h1 class="wide silver" style="font-size:120px;margin-top:24px;line-height:.92">Aura<br>Store</h1>
      <p style="margin-top:30px;font-size:30px;color:rgba(255,255,255,.85)">by Mouhib Hamzaoui</p>
      <p class="label" style="margin-top:20px;font-size:16px">github.com/HMMOUHIB</p></div>`), 1080, 1920, 'social/stories/story-03-end.jpg', { scale: 1 });

  // YouTube thumbnail
  await save(`${sky}${peaks(0.4)}
    <div style="position:absolute;left:56px;top:70px">${kicker('Product film')}<h1 class="wide silver" style="font-size:110px;margin-top:14px;line-height:.9">Aura<br>Store</h1></div>
    <div class="stage">
      <div style="position:absolute;left:600px;top:70px;width:640px;transform:rotateY(-14deg);filter:drop-shadow(0 30px 40px rgba(0,0,0,.6))">${browserFrame(shot('01-home-hero'), 'aura.store')}</div>
      <div style="position:absolute;left:1080px;top:300px;width:150px;transform:rotateY(-8deg)">${phone(shot('04-product', 'mobile'))}</div>
    </div>`, 1280, 720, 'social/youtube/thumbnail-1280x720.jpg', { scale: 1 });
}

// ── 10 diagrams ─────────────────────────────────────────────
if (want('diagrams')) {
  const box = (x, y, w, h, kick, title, lines, accent) => `
    <div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-radius:16px;padding:22px 24px;background:rgba(6,14,18,.78);border:1px solid ${accent ? 'rgba(255,46,46,.55)' : 'rgba(255,255,255,.16)'};box-shadow:0 30px 60px -30px rgba(0,0,0,.8)">
      <p class="mono" style="font-size:11px">${kick}</p>
      <p class="wide silver" style="font-size:22px;margin:10px 0 14px">${title}</p>
      ${lines.map((l) => `<p style="font-size:13.5px;line-height:1.55;color:rgba(255,255,255,.78)">${l}</p>`).join('')}
    </div>`;
  const arrow = (x1, y1, x2, y2, label = '') => `
    <svg style="position:absolute;inset:0;overflow:visible" width="1600" height="1000"><defs><marker id="a" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#ff2e2e"/></marker></defs>
    <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="rgba(255,255,255,.55)" stroke-width="2" stroke-dasharray="6 6" marker-end="url(#a)"/></svg>
    ${label ? `<p class="mono" style="position:absolute;left:${(x1 + x2) / 2 - 110}px;top:${(y1 + y2) / 2 - 26}px;width:220px;text-align:center;font-size:10.5px;color:rgba(255,255,255,.75)">${label}</p>` : ''}`;
  await save(`${sky}
    <p class="mono" style="position:absolute;left:70px;top:46px"><span class="dot"></span>Architecture</p>
    <p class="wide silver" style="position:absolute;left:70px;top:78px;font-size:40px">How Aura Store runs</p>
    ${box(70, 200, 330, 330, 'Browser', 'React SPA', ['React 18 + Vite 5', 'React Router 6 (lazy routes)', 'TanStack Query (server state)', 'Motion (animation)', 'View Transitions API'], false)}
    ${box(520, 170, 420, 390, 'Apache · XAMPP', 'PHP 8.2 JSON API', ['index.php: serves the built app', 'api/auth.php: sign-up, OTP, reset', 'api/catalog.php · checkout.php', 'api/account.php · admin.php', 'api/assistant.php · track.php', 'Sessions, CSRF header, rate limits'], true)}
    ${box(1080, 150, 450, 250, 'Database', 'MariaDB 10.4', ['PDO prepared statements', 'Schema migrations on first request', 'Demo data flagged is_demo = 1'], false)}
    ${box(1080, 450, 450, 190, 'Email', 'PHPMailer → Gmail SMTP', ['Six-digit codes for sign-up and reset', 'Valid 10 minutes, 5 tries'], false)}
    ${box(1080, 690, 450, 230, 'Assistant service', 'FastAPI → Groq', ['chatbot/backend/main.py', 'Called only by the PHP API (shared key)', 'Store facts sent with every question'], false)}
    ${box(520, 640, 420, 280, 'Build', 'dist/ + public/', ['npm run build → dist/ (hashed assets)', 'public/images: photos, cut-outs, scene', 'Runs on plain XAMPP, no Node needed'], false)}
    ${arrow(400, 330, 515, 330, 'JSON + CSRF')}
    ${arrow(940, 300, 1075, 270, 'SQL')}
    ${arrow(940, 470, 1075, 540, 'SMTP')}
    ${arrow(940, 530, 1075, 780, 'HTTP + secret')}
    ${arrow(730, 640, 730, 565)}`, 1600, 1000, 'diagrams/architecture.webp');

  const step = (x, y, n, title, sub, accent) => `
    <div style="position:absolute;left:${x}px;top:${y}px;width:230px">
      <p class="mono" style="font-size:11px;${accent ? 'color:#ff5b4f' : ''}">${n}</p>
      <div style="margin-top:10px;padding:18px 18px 16px;border-radius:14px;background:rgba(6,14,18,.78);border:1px solid ${accent ? 'rgba(255,46,46,.55)' : 'rgba(255,255,255,.16)'}">
        <p class="wide silver" style="font-size:17px">${title}</p>
        <p style="font-size:12.5px;line-height:1.5;color:rgba(255,255,255,.75);margin-top:8px">${sub}</p>
      </div>
    </div>`;
  await save(`${sky}
    <p class="mono" style="position:absolute;left:70px;top:46px"><span class="dot"></span>User journeys</p>
    <p class="wide silver" style="position:absolute;left:70px;top:78px;font-size:40px">From first scroll to delivered</p>
    <p class="mono" style="position:absolute;left:70px;top:190px">Buyer</p>
    ${step(70, 225, '01', 'Home', 'Garments drifting in the hero, featured rows', false)}
    ${step(330, 225, '02', 'Shop', 'Filters, search, collections', false)}
    ${step(590, 225, '03', 'Product', 'Gallery, sizes, size guide', false)}
    ${step(850, 225, '04', 'Sign up', 'Six-digit code by email', true)}
    ${step(1110, 225, '05', 'Checkout', 'Server-priced, pay on delivery', false)}
    ${step(1110, 470, '06', 'Account', 'Order timeline, inbox, reviews', false)}
    ${step(850, 470, '··', 'Assistant', 'Sizes, stock, shipping, orders', true)}
    <p class="mono" style="position:absolute;left:70px;top:700px">Manager</p>
    ${step(70, 735, '01', 'Overview', 'Revenue, orders, what needs attention', false)}
    ${step(330, 735, '02', 'Orders', 'Status changes notify the buyer', true)}
    ${step(590, 735, '03', 'Inventory', 'Stock moves, low-stock alerts', false)}
    ${step(850, 735, '04', 'Analytics', 'Funnel, sizes, geography', false)}
    ${step(1110, 735, '05', 'Analyst', 'Asks the live numbers', true)}`, 1600, 1000, 'diagrams/user-journeys.webp');
}

await browser.close();
