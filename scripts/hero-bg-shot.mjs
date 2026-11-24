// Captura do Hero sem lente (textura de fundo completa, sem indicador de rolagem). Só leitura.
import { chromium } from '@playwright/test';
import path from 'node:path';
import os from 'node:os';
import { mkdirSync } from 'node:fs';
const base = process.env.BASE ?? 'http://127.0.0.1:3102';
const out = 'docs/evidence/texture';
mkdirSync(out, { recursive: true });
const shell = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe');
const b = await chromium.launch({ executablePath: shell, args: ['--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
for (const [vw, vh, tag, opts] of [[1440, 900, '1440', {}], [1678, 906, '1678', {}], [390, 844, '390', { hasTouch: true, isMobile: true, deviceScaleFactor: 2 }]]) {
  const ctx = await b.newContext({ viewport: { width: vw, height: vh }, ...opts });
  const p = await ctx.newPage();
  await p.goto(`${base}/?preloader=0&gov=0`, { waitUntil: 'networkidle' });
  await p.waitForFunction(() => !!document.documentElement.dataset.lensReady);
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `${out}/hero-${tag}-sem-lente.png` });
  if (tag === '1440') {
    const cue = await p.evaluate(() => document.querySelectorAll('[data-scroll-cue]').length + (document.body.textContent.includes('Scroll para explorar') ? 1 : 0));
    console.log(cue === 0 ? 'PASS' : 'FAIL', ' sem indicador de rolagem', cue);
  }
  await ctx.close();
}
await b.close();
