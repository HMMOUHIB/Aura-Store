// Shared look for every showcase visual: the app's own fonts, sky, silver type and device frames.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

export const TOOLS = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(TOOLS, '../..');
export const SHOTS = path.join(ROOT, 'showcase/screenshots');
export const url = (p) => pathToFileURL(p).href;
export const shot = (name, dir = 'desktop') => url(path.join(SHOTS, dir, `${name}.webp`));
const font = (f) => url(path.join(ROOT, 'node_modules/@fontsource-variable', f));
export const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';

export const CSS = `
@font-face { font-family: 'Archivo'; src: url('${font('archivo/files/archivo-latin-wdth-normal.woff2')}') format('woff2'); font-weight: 100 900; font-stretch: 62% 125%; }
@font-face { font-family: 'Mono'; src: url('${font('jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2')}') format('woff2'); font-weight: 100 800; }
:root {
  --sky-1: #2b6d84; --sky-2: #1b4f63; --sky-3: #0f3141; --sky-4: #071822; --night: #030608;
  --red: #ff2e2e; --tile: #d9d9d7; --text: #ecebe6; --dim: rgba(255,255,255,.62);
  --silver: linear-gradient(180deg, #ffffff 0%, #eef3f4 38%, #a9bcc3 62%, #e9eff0 80%, #8fa6ae 100%);
}
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 100%; height: 100%; }
body { font-family: 'Archivo', sans-serif; color: var(--text); background: var(--night); overflow: hidden; -webkit-font-smoothing: antialiased; }
.sky { position: absolute; inset: 0; background:
  radial-gradient(70% 50% at 50% 22%, rgba(78,160,186,.45), transparent 70%),
  linear-gradient(180deg, var(--sky-1) 0%, var(--sky-2) 30%, var(--sky-3) 56%, var(--sky-4) 78%, var(--night) 100%); }
.sky::after { content: ''; position: absolute; inset: 0; opacity: .14; mix-blend-mode: overlay;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"); }
.silver { background: var(--silver); -webkit-background-clip: text; background-clip: text; color: transparent; }
.wide { font-stretch: 125%; font-weight: 820; text-transform: uppercase; letter-spacing: .035em; line-height: .95; }
.mono { font-family: 'Mono', monospace; font-size: 13px; letter-spacing: .16em; text-transform: uppercase; color: var(--dim); }
.red { color: var(--red); text-shadow: 0 0 18px rgba(255,30,30,.5); }
.dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: var(--red); box-shadow: 0 0 10px var(--red); margin-right: 10px; vertical-align: middle; }

/* browser: generic dark chrome */
.browser { border-radius: 14px; overflow: hidden; background: #0b0f12; border: 1px solid rgba(255,255,255,.12); box-shadow: 0 60px 120px -40px rgba(0,0,0,.85), 0 0 0 1px rgba(0,0,0,.6); }
.browser .bar { height: 40px; display: flex; align-items: center; gap: 8px; padding: 0 16px; background: #12171b; border-bottom: 1px solid rgba(255,255,255,.07); }
.browser .bar i { width: 11px; height: 11px; border-radius: 50%; background: #2c3439; }
.browser .bar .addr { flex: 1; max-width: 460px; margin: 0 auto; height: 24px; border-radius: 999px; background: #0a0e11; border: 1px solid rgba(255,255,255,.08);
  font-family: 'Mono', monospace; font-size: 11px; color: rgba(255,255,255,.5); display: grid; place-items: center; letter-spacing: .04em; }
.browser img { display: block; width: 100%; }

/* laptop: generic, no logo */
.laptop { position: relative; }
.laptop .lid { border-radius: 18px 18px 6px 6px; padding: 14px 14px 18px; background: linear-gradient(180deg, #1b2125, #0d1114); border: 1px solid rgba(255,255,255,.12); box-shadow: 0 80px 120px -50px rgba(0,0,0,.9); }
.laptop .lid img { display: block; width: 100%; border-radius: 4px; }
.laptop .base { height: 22px; margin: 0 -7%; border-radius: 2px 2px 18px 18px; background: linear-gradient(180deg, #2a3237 0%, #151a1e 60%, #0b0e10 100%); border: 1px solid rgba(255,255,255,.1); }
.laptop .base::before { content: ''; display: block; width: 16%; height: 8px; margin: 0 auto; border-radius: 0 0 10px 10px; background: #0b0e10; }

/* phone: generic */
.phone { position: relative; border-radius: 52px; padding: 12px; background: linear-gradient(160deg, #262e33, #0b0e10); border: 1px solid rgba(255,255,255,.14); box-shadow: 0 60px 100px -40px rgba(0,0,0,.9); }
.phone img { display: block; width: 100%; border-radius: 41px; }
.phone::after { content: ''; position: absolute; top: 24px; left: 50%; width: 10px; height: 10px; margin-left: -5px; border-radius: 50%; background: #05080a; box-shadow: 0 0 0 2px #11171a; }

.card { border-radius: 14px; overflow: hidden; border: 1px solid rgba(255,255,255,.12); box-shadow: 0 40px 80px -30px rgba(0,0,0,.85); background: #070b0d; }
.card img { display: block; width: 100%; }
`;

/** Renders an HTML string at w×h (CSS px) and returns a PNG buffer at 2× density. */
let n = 0;
export async function render(browser, html, w, h, scale = 2) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
  // a real file, so the page may load the local screenshots and fonts
  const file = path.join(TOOLS, '.cache', `frame-${process.pid}-${n++}.html`);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${html}</body></html>`);
  await page.goto(url(file), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
  const buf = await page.screenshot({ type: 'png' });
  await page.close();
  await fs.rm(file, { force: true });
  return buf;
}

export const launch = () => chromium.launch({ executablePath: CHROME });
