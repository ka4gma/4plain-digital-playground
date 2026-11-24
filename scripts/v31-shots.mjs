// V3.1: links parcialmente revelados (zoom 2x) e lupa do tablet.
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import path from 'node:path'; import os from 'node:os';
const base = process.argv[2] ?? 'http://127.0.0.1:3102';
const out = process.argv[3] ?? 'docs/evidence/v31/after'; mkdirSync(out, { recursive: true });
const shell = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe');
const b = await chromium.launch({ executablePath: shell });
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  await p.goto(base + '/?debug', { waitUntil: 'networkidle' });
  await p.waitForFunction(() => !!document.documentElement.dataset.lensReady);
  await p.evaluate(() => document.fonts.ready);
  const links = await p.evaluate(() => [...document.querySelectorAll('[data-lens-layer="plain"] nav a')].map((a) => { const r = a.getBoundingClientRect(); return { n: a.textContent.trim().toLowerCase(), l: r.left, r: r.right, y: r.top + r.height / 2 }; }));
  const place = async (x, y) => { await p.mouse.move(x - 50, y + 60); await p.mouse.move(x, y, { steps: 8 }); await p.waitForTimeout(900); };
  const shots = [
    ['parcial-borda-esquerda-processo', links[1].l - 120 + 12, links[1].y],
    ['parcial-meio-trabalhos', links[0].l + 28, links[0].y + 90],
    ['parcial-entre-capacidades-contato', (links[2].r + links[3].l) / 2 + 40, links[2].y - 60],
    ['parcial-borda-direita-capacidades', links[2].r + 125, links[2].y],
  ];
  for (const [n, x, y] of shots) {
    await place(x, y);
    await p.screenshot({ path: path.join(out, `v31-1440-${n}.png`), clip: { x: 880, y: 0, width: 560, height: 190 } });
  }
  await ctx.close();
}
for (const w of [768]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 1024 }, hasTouch: true, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  await p.goto(base + '/?debug', { waitUntil: 'networkidle' });
  await p.waitForFunction(() => !!document.documentElement.dataset.lensReady);
  await p.evaluate(() => document.fonts.ready);
  const cdp = await ctx.newCDPSession(p);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  const links = await p.evaluate(() => [...document.querySelectorAll('[data-lens-layer="plain"] nav a')].map((a) => { const r = a.getBoundingClientRect(); return { n: a.textContent.trim().toLowerCase(), x: r.left + r.width / 2, y: r.top + r.height / 2 }; }));
  for (const l of links) {
    await touch('touchStart', l.x, l.y + 144); await p.waitForTimeout(340);
    await p.screenshot({ path: path.join(out, `v31-${w}-lupa-${l.n}.png`), clip: { x: 0, y: 0, width: w, height: 200 } });
    await touch('touchEnd', 0, 0); await p.waitForTimeout(700);
  }
  await touch('touchStart', 384, 520); await p.waitForTimeout(340);
  await p.screenshot({ path: path.join(out, `v31-${w}-lupa-palavra.png`) });
  await touch('touchEnd', 0, 0);
  await ctx.close();
}
await b.close();
