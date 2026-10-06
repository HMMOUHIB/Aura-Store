// Real screenshots of the running app (desktop at 2x, phone at 3x) into showcase/screenshots.
// Needs the app running with demo data, and two accounts on SHOWCASE_URL, passed in the environment:
//   SHOWCASE_URL     a server where MANAGER_EMAIL is the store manager (e.g. STORE_MANAGER_EMAIL=… php -S 127.0.0.1:8091 tools/dev-router.php)
//   MAIL_URL         a server with email on, for the sign-up code step (the send itself is stubbed: no email leaves)
//   MANAGER_EMAIL / MANAGER_PASSWORD, BUYER_EMAIL / BUYER_PASSWORD (a demo customer with orders)
//   HERO_PRODUCT     the product shown on the product, bag and editor screens
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { launch, SHOTS } from './brand.mjs';

const SHOW = process.env.SHOWCASE_URL || 'http://127.0.0.1:8091/';
const MAIL = process.env.MAIL_URL || 'http://127.0.0.1:8090/';
const HERO = process.env.HERO_PRODUCT || 'afterdark-leather-jacket';
const need = (k) => process.env[k] || (() => { throw new Error(`${k} is not set`); })();
const ONLY = process.env.ONLY ? new Set(process.env.ONLY.split(',')) : null; // e.g. ONLY=store,admin
const run = (part) => !ONLY || ONLY.has(part);

await fs.mkdir(path.join(SHOTS, 'desktop'), { recursive: true });
await fs.mkdir(path.join(SHOTS, 'mobile'), { recursive: true });
const browser = await launch();
const errors = [];

async function ctx(w, h, dpr) {
  const c = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: w < 700, hasTouch: w < 700 });
  const p = await c.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 160)); });
  return [c, p];
}
const settle = (p, ms = 1800) => p.waitForTimeout(ms);
const open = async (p, url, ms = 2200) => { await p.goto(url, { waitUntil: 'load' }); await settle(p, ms); };
const waitReply = (p) => p.waitForFunction(() => document.querySelectorAll('.ai-turn:not(.is-user)').length > 0, null, { timeout: 45000 }).catch(() => {});
async function login(p, base, email, password) {
  await p.goto(base, { waitUntil: 'load' });
  const status = await p.evaluate(async ([email, password]) => {
    const s = await (await fetch('api/session.php')).json();
    const r = await fetch('api/auth.php', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': s.csrf }, body: JSON.stringify({ action: 'login', email, password }) });
    return r.status;
  }, [email, password]);
  if (status !== 200) throw new Error(`login failed for ${email} (${status})`);
}
async function shot(p, dir, name, opts = {}) {
  await sharp(await p.screenshot(opts)).webp({ quality: 86 }).toFile(path.join(SHOTS, dir, `${name}.webp`));
  console.log(dir, name);
}

// ── storefront, signed out ──
if (run('store')) {
  const [c, p] = await ctx(1440, 900, 2);
  await open(p, SHOW, 3200);
  await shot(p, 'desktop', '01-home-hero');
  await p.evaluate(() => scrollTo(0, innerHeight * 0.45)); await settle(p, 1400);
  await shot(p, 'desktop', '02-home-scroll');
  await p.evaluate(() => scrollTo(0, document.querySelector('.sw-feat').offsetTop - 40)); await settle(p, 1600);
  await shot(p, 'desktop', '03-home-featured');
  await open(p, SHOW + 'shop');
  await p.evaluate(() => scrollTo(0, 260)); await settle(p, 1000);
  await shot(p, 'desktop', '04-shop');
  await open(p, SHOW + 'collections');
  await shot(p, 'desktop', '05-collections');
  await open(p, SHOW + 'product/' + HERO, 2600);
  await shot(p, 'desktop', '06-product');
  await p.locator('.pdp-size:not([disabled])').nth(2).click();
  await p.locator('button:has-text("Add to bag")').first().click(); await settle(p, 1500);
  await shot(p, 'desktop', '07-bag');
  await open(p, SHOW + 'help', 1200);
  await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await settle(p, 2000);
  await shot(p, 'desktop', '08-footer');
  await open(p, SHOW, 1500);
  await p.click('.ai-launch'); await settle(p, 600);
  await p.click('.ai-chip:has-text("What\'s new?")'); await waitReply(p); await settle(p, 1200);
  await shot(p, 'desktop', '09-assistant');
  await c.close();
}

// ── sign-up and its email-code step ──
if (run('signup')) {
  const [c, p] = await ctx(1440, 900, 2);
  await p.route('**/api/auth.php', async (route) => {
    const b = route.request().postDataJSON?.() || {};
    if (b.action === 'register') return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, step: 'verify', email: b.email, expires: Math.floor(Date.now() / 1000) + 600 }) });
    return route.continue();
  });
  await open(p, MAIL + 'signup', 2000);
  await shot(p, 'desktop', '10-signup');
  await p.fill('#su-name', 'Hamzaoui Mouhib'); await p.fill('#su-email', 'you@example.com'); await p.fill('#su-pw', 'a-long-passphrase');
  await p.click('button[type=submit]'); await settle(p, 1500);
  await shot(p, 'desktop', '11-signup-code');
  await c.close();
}

// ── a demo customer's account ──
if (run('buyer')) {
  const [c, p] = await ctx(1440, 900, 2);
  await login(p, SHOW, need('BUYER_EMAIL'), need('BUYER_PASSWORD'));
  await open(p, SHOW + 'account');
  await shot(p, 'desktop', '12-account');
  await open(p, SHOW + 'account/orders', 2000);
  await shot(p, 'desktop', '13-account-orders');
  await open(p, SHOW + 'product/aura-core-hoodie', 1800);
  await p.locator('.pdp-size:not([disabled])').nth(2).click();
  await p.locator('button:has-text("Add to bag")').first().click(); await settle(p, 900);
  await open(p, SHOW + 'checkout');
  await shot(p, 'desktop', '14-checkout');
  await c.close();
}

// ── the Command Center ──
if (run('admin')) {
  const [c, p] = await ctx(1440, 900, 2);
  await login(p, SHOW, need('MANAGER_EMAIL'), need('MANAGER_PASSWORD'));
  for (const [route, name, wait] of [['admin', '20-admin-overview', 3200], ['admin/analytics', '21-admin-analytics', 3200], ['admin/products', '22-admin-products', 2400],
    ['admin/orders', '24-admin-orders', 2400], ['admin/inventory', '26-admin-inventory', 2400], ['admin/customers', '27-admin-customers', 2400], ['admin/promotions', '28-admin-promotions', 2400]]) {
    await open(p, SHOW + route, wait);
    await shot(p, 'desktop', name);
  }
  const pid = await p.evaluate(async ([api, slug]) => (await (await fetch(api)).json()).products.find((x) => x.slug === slug).id, [SHOW + 'api/catalog.php', HERO]);
  await open(p, SHOW + 'admin/products/' + pid, 2600);
  await shot(p, 'desktop', '23-admin-product-editor');
  await open(p, SHOW + 'admin/orders', 2000);
  await p.locator('.cc-table tbody tr.is-link').first().click(); await settle(p, 2400);
  await shot(p, 'desktop', '25-admin-order');
  await open(p, SHOW + 'admin');
  await p.click('.ai-launch'); await settle(p, 600);
  await p.click('.ai-chip:has-text("Stock report")'); await waitReply(p); await settle(p, 1200);
  await shot(p, 'desktop', '29-admin-analyst');
  await c.close();
}

// ── phone ──
if (run('phone')) {
  const [c, p] = await ctx(390, 844, 3);
  await open(p, SHOW, 3500);
  await shot(p, 'mobile', '01-home-hero');
  await p.evaluate(() => scrollTo(0, document.querySelector('.sw-feat').offsetTop - 20)); await settle(p, 1600);
  await shot(p, 'mobile', '02-home-featured');
  await open(p, SHOW + 'shop');
  await p.evaluate(() => scrollTo(0, 220)); await settle(p, 900);
  await shot(p, 'mobile', '03-shop');
  await open(p, SHOW + 'product/' + HERO);
  await shot(p, 'mobile', '04-product');
  await p.click('.ai-launch'); await settle(p, 700);
  await p.click('.ai-chip:has-text("Help me pick a size")'); await waitReply(p); await settle(p, 1000);
  await shot(p, 'mobile', '05-assistant');
  await c.close();
}

// ── tablet ──
if (run('tablet')) {
  await fs.mkdir(path.join(SHOTS, 'tablet'), { recursive: true });
  const [c, p] = await ctx(820, 1180, 2);
  await open(p, SHOW, 3500);
  await shot(p, 'tablet', '01-home-hero');
  await open(p, SHOW + 'shop');
  await p.evaluate(() => scrollTo(0, 200)); await settle(p, 900);
  await shot(p, 'tablet', '02-shop');
  await c.close();
}

console.log(errors.length ? 'CONSOLE ERRORS:\n' + errors.join('\n') : 'no console errors');
await browser.close();
