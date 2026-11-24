// Captura da textura de meio-tom do Hero: sem lente (dois instantes do loop) e com lente. Só leitura.
import { chromium } from '@playwright/test';
import path from 'node:path';
import os from 'node:os';
import { mkdirSync } from 'node:fs';

const base = process.env.BASE ?? 'http://127.0.0.1:3102';
const out = 'docs/evidence/halftone-bg';
mkdirSync(out, { recursive: true });
const shell = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe');
const b = await chromium.launch({ executablePath: shell, args: ['--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const logs = [];
const check = (n, ok, d = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}  ${d}`);
const open = async (vw, vh, q = '', opts = {}) => {
  const ctx = await b.newContext({ viewport: { width: vw, height: vh }, ...opts });
  const p = await ctx.newPage();
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !m.text().includes('GL Driver') && !m.text().includes('ReadPixels') && logs.push(m.text().slice(0, 160)));
  p.on('pageerror', (e) => logs.push(String(e)));
  await p.goto(`${base}/?preloader=0${q}`, { waitUntil: 'networkidle' });
  await p.waitForFunction(() => !!document.documentElement.dataset.lensReady);
  await p.waitForTimeout(800);
  return { ctx, p };
};
const cv = (p) => p.evaluate(() => { const c = document.querySelector('canvas[data-halftone]'); return { ambient: c?.dataset.ambient, painted: c?.dataset.painted, vis: c ? getComputedStyle(c).visibility : null }; });

// 1. sem lente: textura visível e em movimento
{
  const { ctx, p } = await open(1440, 900);
  const s0 = await cv(p);
  check('sem lente: textura de fundo visível', s0.ambient === 'true' && s0.vis === 'visible' && s0.painted !== 'true', JSON.stringify(s0));
  const a = await p.screenshot({ path: `${out}/1440-textura-t0.png` });
  await p.waitForTimeout(3000);
  const c = await p.screenshot({ path: `${out}/1440-textura-t3.png` });
  check('textura em loop: quadros diferentes com 3 s de intervalo', Buffer.compare(a, c) !== 0);
  await ctx.close();
}
// 2. com lente
{
  const { ctx, p } = await open(1440, 900);
  await p.mouse.move(500, 300);
  await p.mouse.move(700, 450, { steps: 12 });
  await p.waitForTimeout(900);
  await p.screenshot({ path: `${out}/1440-textura-lente.png` });
  const s = await cv(p);
  check('com lente: halo lime + textura', s.painted === 'true' && s.ambient === 'true', JSON.stringify(s));
  await ctx.close();
}
// 3. reduced motion: textura parada, mas visível
{
  const { ctx, p } = await open(1440, 900, '', { reducedMotion: 'reduce' });
  const a = await p.screenshot();
  await p.waitForTimeout(1500);
  const c = await p.screenshot({ path: `${out}/1440-textura-reduced.png` });
  const s = await cv(p);
  check('reduced motion: textura estática visível', s.ambient === 'true' && Buffer.compare(a, c) === 0, JSON.stringify(s));
  await ctx.close();
}
// 4. mobile
{
  const { ctx, p } = await open(390, 844, '', { hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  await p.screenshot({ path: `${out}/390-textura.png` });
  check('390: textura visível', (await cv(p)).ambient === 'true');
  await ctx.close();
}
// 5. ?bg=0 desliga
{
  const { ctx, p } = await open(1440, 900, '&bg=0');
  const s = await cv(p);
  check('?bg=0: sem textura', s.ambient !== 'true', JSON.stringify(s));
  await ctx.close();
}
check('console sem erros', logs.length === 0, logs.slice(0, 3).join(' | '));
await b.close();
