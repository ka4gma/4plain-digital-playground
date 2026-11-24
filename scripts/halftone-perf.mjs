// Custo do tick da lente (inclui o desenho do meio-tom) com o mouse varrendo a palavra. Só JS; sem GPU.
import { chromium } from '@playwright/test';
import path from 'node:path';
import os from 'node:os';

const base = process.env.BASE ?? 'http://127.0.0.1:3102';
const shell = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe');
const b = await chromium.launch({ executablePath: shell });
for (const [vw, vh, y] of [[1440, 900, 640], [390, 844, 220]]) {
  const ctx = await b.newContext({ viewport: { width: vw, height: vh } });
  const p = await ctx.newPage();
  await p.goto(`${base}/?debug${process.env.EXTRA ?? ""}`, { waitUntil: 'networkidle' });
  await p.waitForFunction(() => !!document.documentElement.dataset.lensReady);
  await p.mouse.move(vw * 0.1, y);
  await p.waitForTimeout(300);
  await p.evaluate(() => window.__lens.resetStats());
  for (let k = 0; k < 3; k += 1) {
    await p.mouse.move(vw * 0.9, y, { steps: 60 });
    await p.mouse.move(vw * 0.1, y, { steps: 60 });
  }
  await p.waitForTimeout(300);
  const s = await p.evaluate(() => window.__lens.stats());
  console.log(`${vw}: tick avg ${s.tickMsAvg.toFixed(2)} p95 ${s.tickMsP95.toFixed(2)} max ${s.tickMsMax.toFixed(2)} ms · frame avg ${s.frameMsAvg.toFixed(1)} ms · tier ${s.tier}`);
  await ctx.close();
}
await b.close();
