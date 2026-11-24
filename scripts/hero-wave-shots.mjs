// QA do Hero lime: fundo lime, título preto, onda da Connection espelhada fechando o Hero (animada por clip-path),
// textura da página em movimento sob a onda. Só leitura.
import { chromium } from '@playwright/test';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { mkdirSync } from 'node:fs';

const base = process.env.BASE ?? 'http://127.0.0.1:3102';
const out = 'docs/evidence/hero-wave';
mkdirSync(out, { recursive: true });
const shell = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe');
const b = await chromium.launch({ executablePath: shell, args: ['--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const logs = [];
const check = (n, ok, d = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}  ${d}`);
const md5 = (buf) => crypto.createHash('md5').update(buf).digest('hex').slice(0, 8);

for (const [vw, vh] of [[1440, 900], [390, 844]]) {
  const ctx = await b.newContext({ viewport: { width: vw, height: vh }, ...(vw < 768 ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}) });
  const p = await ctx.newPage();
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !m.text().includes('GL Driver') && !m.text().includes('ReadPixels') && logs.push(m.text().slice(0, 160)));
  p.on('pageerror', (e) => logs.push(String(e)));
  await p.goto(`${base}/?preloader=0&gov=0`, { waitUntil: 'networkidle' });
  await p.waitForFunction(() => !!document.documentElement.dataset.lensReady);
  await p.waitForTimeout(800);

  const info = await p.evaluate(() => {
    const scope = document.querySelector('[data-reveal-scope="entrance"]');
    const word = scope.querySelector('[data-lens-layer="plain"] [data-lens-target="word"]');
    const rib = document.querySelector('#topo + div');
    return {
      bg: getComputedStyle(scope).backgroundColor,
      word: getComputedStyle(word).color,
      wordOp: getComputedStyle(word).opacity,
      ribBg: rib ? getComputedStyle(rib).backgroundColor : null,
      ribBottomGap: rib ? Math.round(document.querySelector('#topo').getBoundingClientRect().bottom - rib.getBoundingClientRect().bottom) : null,
    };
  });
  check(`${vw}: Hero lime, título preto e opaco, faixa lime-800 colada no fim`, info.bg === 'rgb(203, 211, 47)' && info.wordOp === '1' && info.ribBg === 'rgb(105, 109, 24)' && info.ribBottomGap === 0 && /^rgb\((5, 5, 5|0, 0, 0)\)/.test(info.word), JSON.stringify(info));
  await p.screenshot({ path: `${out}/${vw}-hero.png` });
  check(`${vw}: sem overflow horizontal`, !(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)));

  // a onda anda: o clip-path muda com o tempo
  const c1 = await p.evaluate(() => document.querySelector('#topo').style.clipPath);
  await p.waitForTimeout(900);
  const c2 = await p.evaluate(() => document.querySelector('#topo').style.clipPath);
  const r2 = await p.evaluate(() => document.querySelector('#topo + div').style.clipPath);
  check(`${vw}: onda animada (clip-path do Hero e da faixa mudam)`, c1 !== c2 && r2.length > 100, `${c1.length}/${c2.length}`);

  // lente sobre o Hero lime: revela o escuro
  await p.mouse.move(vw * 0.3, vh * 0.3);
  await p.mouse.move(vw * 0.5, vh * 0.45, { steps: 8 });
  await p.waitForTimeout(900);
  await p.screenshot({ path: `${out}/${vw}-lente.png` });

  await p.evaluate(() => window.scrollTo(0, Math.round(innerHeight * 0.55)));
  await p.waitForTimeout(700);
  await p.screenshot({ path: `${out}/${vw}-transicao.png` });

  // textura da página em movimento
  await p.evaluate(() => window.scrollTo(0, document.getElementById('trabalhos').getBoundingClientRect().top + window.scrollY));
  await p.waitForTimeout(900);
  const clip = { x: 0, y: vh - 260, width: Math.min(vw, 600), height: 200 };
  const hs = [];
  for (let i = 0; i < 4; i += 1) { hs.push(md5(await p.screenshot({ clip }))); await p.waitForTimeout(700); }
  const st = await p.evaluate(() => { const c = document.querySelector('canvas[data-page-texture]'); return { shown: c.dataset.shown, frozen: c.dataset.frozen ?? null }; });
  check(`${vw}: textura da página se move (${new Set(hs).size} quadros distintos em 4)`, new Set(hs).size >= 3 && st.shown === 'true' && st.frozen === null, JSON.stringify(st));
  await ctx.close();
}
check('console sem erros', logs.length === 0, logs.slice(0, 3).join(' | '));
await b.close();
