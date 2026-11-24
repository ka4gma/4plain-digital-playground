// Capturas do Hero sem ondas e sem a frase/assinatura (repouso, lente no miolo, lente aberta). Só leitura.
import { chromium } from '@playwright/test';
import path from 'node:path';
import os from 'node:os';
import { mkdirSync } from 'node:fs';

const base = process.env.BASE ?? 'http://127.0.0.1:3102';
const out = 'docs/evidence/hero-clean';
mkdirSync(out, { recursive: true });
const shell = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe');
const b = await chromium.launch({ executablePath: shell });
const logs = [];

for (const [vw, vh, tag] of [[1440, 900, '1440'], [390, 844, '390']]) {
  const ctx = await b.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !m.text().includes('GL Driver') && logs.push(`${tag}: ${m.text().slice(0, 160)}`));
  p.on('pageerror', (e) => logs.push(`${tag}: ${String(e).slice(0, 160)}`));
  await p.goto(`${base}/?gov=0&preloader=0`, { waitUntil: 'networkidle' });
  await p.waitForFunction(() => !!document.documentElement.dataset.lensReady);
  await p.waitForTimeout(500);
  await p.screenshot({ path: `${out}/${tag}-repouso.png` });
  if (vw === 1440) {
    await p.mouse.move(300, 300);
    await p.mouse.move(700, 620, { steps: 12 });
    await p.waitForTimeout(800);
    await p.screenshot({ path: `${out}/1440-lente-palavra.png` });
    await p.mouse.down();
    await p.waitForTimeout(1200);
    await p.screenshot({ path: `${out}/1440-lente-aberta.png` });
    await p.mouse.up();
  }
  const has = await p.evaluate(() => ({ waves: document.querySelectorAll('[data-wave-field]').length, tagline: /percebidos pelo seu valor/.test(document.body.innerText), h1: document.querySelector('h1')?.textContent }));
  console.log(tag, JSON.stringify(has));
  await ctx.close();
}
console.log('console:', JSON.stringify(logs));
await b.close();
