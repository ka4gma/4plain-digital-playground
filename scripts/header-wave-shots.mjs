// QA: cabeçalho de todas as cenas com a borda de baixo em onda animada, faixa lime-800 e pontos. Só leitura.
import { chromium } from '@playwright/test';
import path from 'node:path';
import os from 'node:os';
import { mkdirSync } from 'node:fs';

const base = process.env.BASE ?? 'http://127.0.0.1:3102';
const out = 'docs/evidence/header-wave';
mkdirSync(out, { recursive: true });
const shell = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe');
const b = await chromium.launch({ executablePath: shell, args: ['--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const logs = [];
const check = (n, ok, d = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}  ${d}`);
for (const [vw, vh] of [[1440, 900], [390, 844]]) {
  const ctx = await b.newContext({ viewport: { width: vw, height: vh }, ...(vw < 768 ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}) });
  const p = await ctx.newPage();
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !m.text().includes('GL Driver') && !m.text().includes('ReadPixels') && logs.push(m.text().slice(0, 160)));
  p.on('pageerror', (e) => logs.push(String(e)));
  await p.goto(`${base}/?preloader=0&gov=0`, { waitUntil: 'networkidle' });
  await p.waitForFunction(() => !!document.documentElement.dataset.lensReady);
  await p.waitForTimeout(600);
  const n = await p.evaluate(() => ({ bars: document.querySelectorAll('[data-hwave="bar"]').length, ribbons: document.querySelectorAll('[data-hwave="ribbon"]').length }));
  check(`${vw}: um cabeçalho (barra + faixa) por cena (Hero, Works, Process)`, n.bars === 3 && n.ribbons === 3, JSON.stringify(n));
  const clipH = vw >= 768 ? 190 : 150;
  for (const [id, tag, extra] of [['topo', 'hero', 0], ['trabalhos', 'works', 0], ['processo', 'process', 20]]) {
    await p.evaluate(([i, e]) => window.scrollTo(0, document.getElementById(i).getBoundingClientRect().top + window.scrollY + e), [id, extra]);
    await p.waitForTimeout(700);
    const st = await p.evaluate((i) => {
      const bar = document.querySelector(`#${i} [data-hwave="bar"]`);
      const rib = document.querySelector(`#${i} [data-hwave="ribbon"]`);
      return { bar: bar && getComputedStyle(bar).backgroundColor, rib: rib && getComputedStyle(rib).backgroundColor, a: bar?.style.clipPath.length, c1: bar?.style.clipPath };
    }, id);
    await p.waitForTimeout(500);
    const c2 = await p.evaluate((i) => document.querySelector(`#${i} [data-hwave="bar"]`)?.style.clipPath, id);
    check(`${vw} ${tag}: barra preta, faixa lime-800 e onda animada`, st.bar === 'rgb(5, 5, 5)' && st.rib === 'rgb(105, 109, 24)' && st.c1 !== c2, `${st.bar} ${st.rib}`);
    await p.screenshot({ path: `${out}/${vw}-${tag}.png`, clip: { x: 0, y: 0, width: vw, height: clipH } });
  }
  check(`${vw}: sem overflow horizontal`, !(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)));
  if (vw < 768) {
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.waitForTimeout(500);
    await p.click('#topo summary');
    await p.waitForTimeout(500);
    await p.screenshot({ path: `${out}/390-menu-aberto.png`, clip: { x: 0, y: 0, width: 390, height: 330 } });
  }
  await ctx.close();
}
check('console sem erros', logs.length === 0, logs.slice(0, 3).join(' | '));
await b.close();
