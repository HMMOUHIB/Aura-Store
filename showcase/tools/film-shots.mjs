// Extra real states for the film: full-page scrolls and in-use moments (search typed, filter applied).
// Same environment as capture.mjs (SHOWCASE_URL, MANAGER_EMAIL / MANAGER_PASSWORD, HERO_PRODUCT).
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { launch, SHOTS } from './brand.mjs';

const SHOW = process.env.SHOWCASE_URL || 'http://127.0.0.1:8091/';
const HERO = process.env.HERO_PRODUCT || 'afterdark-leather-jacket';
const OUT = path.join(SHOTS, 'film');
await fs.mkdir(OUT, { recursive: true });
const browser = await launch();
// WebP tops out at 16383 px a side: very tall full-page grabs are scaled to fit
const save = async (buf, name) => {
  const { height } = await sharp(buf).metadata();
  await sharp(buf).resize(height > 16000 ? { height: 16000 } : undefined).webp({ quality: 88 }).toFile(path.join(OUT, `${name}.webp`));
  console.log(name);
};
const PHONE_ONLY = process.env.PHONE_ONLY === '1';
const open = async (p, url, ms = 2600) => { await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(ms); };
// scroll through once so lazy images and reveals have run before the full-page grab
const primeScroll = (p) => p.evaluate(async () => {
  for (let y = 0; y < document.documentElement.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 140)); }
  scrollTo(0, 0); await new Promise((r) => setTimeout(r, 600));
});

if (!PHONE_ONLY) {
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 });
  const p = await c.newPage();
  for (const [route, name] of [['', 'home-full'], ['shop', 'shop-full'], ['product/' + HERO, 'product-full']]) {
    await open(p, SHOW + route); await primeScroll(p);
    await save(await p.screenshot({ fullPage: true }), name);
  }
  // search, typed
  await open(p, SHOW, 2000);
  await p.click('.header-search'); await p.waitForTimeout(700);
  await p.locator('.search-input').focus();
  await p.keyboard.type('leather', { delay: 60 }); await p.waitForTimeout(1400);
  await save(await p.screenshot(), 'search-typed');
  // shop with a filter applied
  await open(p, SHOW + 'shop?category=jackets', 2400);
  await p.evaluate(() => scrollTo(0, 240)); await p.waitForTimeout(800);
  await save(await p.screenshot(), 'shop-filtered');
  await c.close();
}
if (!PHONE_ONLY) {
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 });
  const p = await c.newPage();
  await p.goto(SHOW, { waitUntil: 'load' });
  const ok = await p.evaluate(async ([api, email, password]) => {
    const s = await (await fetch(api + 'session.php')).json();
    const r = await fetch(api + 'auth.php', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': s.csrf }, body: JSON.stringify({ action: 'login', email, password }) });
    return r.ok;
  }, [SHOW + 'api/', process.env.MANAGER_EMAIL, process.env.MANAGER_PASSWORD]);
  if (!ok) throw new Error('manager login failed');
  for (const [route, name] of [['admin', 'admin-full'], ['admin/analytics', 'analytics-full']]) {
    await open(p, SHOW + route, 3400); await primeScroll(p);
    await save(await p.screenshot({ fullPage: true }), name);
  }
  await c.close();
}
{
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const p = await c.newPage();
  await open(p, SHOW, 3200); await primeScroll(p);
  await save(await p.screenshot({ fullPage: true }), 'phone-home-full');
  await open(p, SHOW + 'product/' + HERO, 2600);
  await save(await p.screenshot(), 'phone-product');
  await c.close();
}
await browser.close();
