// Capturas de estados reais (sem modo capture): repouso, lente em movimento, lente sobre cada link.
// Uso: node scripts/v3-shots.mjs <baseUrl> <pastaSaida> [prefixo]
import { chromium } from '@playwright/test';
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const base = process.argv[2] ?? 'http://127.0.0.1:3102';
const out = process.argv[3] ?? 'docs/evidence/v3/after';
const prefix = process.argv[4] ?? 'v3';
mkdirSync(out, { recursive: true });
const shell = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe');
const browser = await chromium.launch(existsSync(shell) ? { executablePath: shell } : {});

const sizes = [
  { w: 1440, h: 900, touch: false },
  { w: 1024, h: 768, touch: false },
  { w: 768, h: 1024, touch: true },
  { w: 390, h: 844, touch: true },
];

for (const s of sizes) {
  const ctx = await browser.newContext({ viewport: { width: s.w, height: s.h }, hasTouch: s.touch, isMobile: s.w < 768, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto(base + '/?debug', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => !!document.documentElement.dataset.lensReady);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  const shot = (name) => page.screenshot({ path: path.join(out, `${prefix}-${s.w}-${name}.png`) });
  await shot('rest');

  const targets = await page.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    const links = Array.from(document.querySelectorAll('[data-lens-layer="plain"] nav a')).filter(vis).map((a) => { const r = a.getBoundingClientRect(); return { name: a.textContent.trim().toLowerCase(), x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    const sum = document.querySelector('[data-lens-layer="plain"] summary');
    if (sum && vis(sum)) { const r = sum.getBoundingClientRect(); links.push({ name: 'menu', x: r.left + r.width / 2, y: r.top + r.height / 2 }); }
    return links;
  });

  const cdp = s.touch ? await ctx.newCDPSession(page) : null;
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  const placeLens = async (cx, cy) => {
    if (s.touch) { await touch('touchStart', cx, cy + 144); await touch('touchMove', cx + 1, cy + 144); await page.waitForTimeout(420); }
    else { await page.mouse.move(cx - 40, cy + 40); await page.mouse.move(cx, cy, { steps: 8 }); await page.waitForTimeout(900); }
  };
  const release = async () => { if (s.touch) { await touch('touchEnd', 0, 0); await page.waitForTimeout(700); } else { await page.mouse.move(s.w / 2, s.h * 0.95); await page.waitForTimeout(700); } };

  await placeLens(s.w * 0.62, s.h * 0.52);
  await shot('lens-word');
  if (s.touch) { await page.waitForTimeout(1000); await shot('lens-open'); }
  await release();

  for (const t of targets) {
    await placeLens(t.x, t.y);
    await shot(`lens-${t.name}`);
    await release();
  }
  // meio caminho entre dois links (a lente corta o texto)
  if (targets.length >= 2 && !s.touch) {
    const a = targets[1];
    const b = targets[2] ?? targets[1];
    await placeLens((a.x + b.x) / 2 + 10, a.y);
    await shot('lens-cross');
  }
  await ctx.close();
}
await browser.close();
console.log('ok', out);
