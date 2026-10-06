// Element-level captures of real UI (for the floating-UI compositions). Needs the app running with demo data.
// SHOWCASE_URL, MANAGER_EMAIL / MANAGER_PASSWORD (an account that opens the Command Center on that server).
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { launch, SHOTS } from './brand.mjs';

const BASE = process.env.SHOWCASE_URL || 'http://127.0.0.1:8091/';
const OUT = path.join(SHOTS, 'parts');
await fs.mkdir(OUT, { recursive: true });
const browser = await launch();
const save = async (loc, name) => { await sharp(await loc.screenshot()).webp({ quality: 90 }).toFile(path.join(OUT, `${name}.webp`)); console.log(name); };
const ONLY_ADMIN = process.env.ONLY_ADMIN === '1';
const waitReply = (p) => p.waitForFunction(() => document.querySelectorAll('.ai-turn:not(.is-user)').length > 0, null, { timeout: 40000 }).catch(() => {});

if (!ONLY_ADMIN) {
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const p = await c.newPage();
  await p.goto(BASE, { waitUntil: 'load' }); await p.waitForTimeout(2200);
  await p.click('.ai-launch'); await p.waitForTimeout(500);
  await p.fill('.ai-form input', 'I want a black jacket');
  await p.click('.ai-send'); await waitReply(p); await p.waitForTimeout(1000);
  await save(p.locator('.ai-panel'), 'assistant-store');
  await p.keyboard.press('Escape');
  await p.evaluate(() => scrollTo(0, document.querySelector('.sw-feat').offsetTop)); await p.waitForTimeout(1500);
  await save(p.locator('.sw-card').nth(0), 'tile-featured-1');
  await save(p.locator('.sw-card').nth(2), 'tile-featured-2');
  await p.goto(BASE + 'product/' + (process.env.HERO_PRODUCT || 'afterdark-leather-jacket'), { waitUntil: 'load' }); await p.waitForTimeout(2200);
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(600);
  await save(p.locator('.pdp-sticky'), 'product-details');
  await c.close();
}
{
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const p = await c.newPage();
  await p.goto(BASE, { waitUntil: 'load' });
  const ok = await p.evaluate(async ([email, password]) => {
    const s = await (await fetch('/api/session.php')).json();
    const r = await fetch('/api/auth.php', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': s.csrf }, body: JSON.stringify({ action: 'login', email, password }) });
    return r.ok;
  }, [process.env.MANAGER_EMAIL, process.env.MANAGER_PASSWORD]);
  if (!ok) throw new Error('manager login failed');
  await p.goto(BASE + 'admin', { waitUntil: 'load' }); await p.waitForTimeout(3200);
  await save(p.locator('.cc-kpis').first(), 'admin-kpis');
  await save(p.locator('.chart-frame').first(), 'admin-revenue');
  await p.goto(BASE + 'admin/analytics', { waitUntil: 'load' }); await p.waitForTimeout(3200);
  const frames = p.locator('.cc-card:has(.funnel)');
  if (await frames.count()) await save(frames.first(), 'admin-funnel');
  await p.goto(BASE + 'admin', { waitUntil: 'load' }); await p.waitForTimeout(2000);
  await p.click('.ai-launch'); await p.waitForTimeout(500);
  await p.click('.ai-chip:has-text("Customer overview")'); await waitReply(p); await p.waitForTimeout(1000);
  await save(p.locator('.ai-panel'), 'assistant-analyst');
  await c.close();
}
await browser.close();
