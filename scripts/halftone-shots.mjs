// QA do meio-tom da fonte no app (build de produção em http://127.0.0.1:3102). Só leitura: abre, move o mouse, captura.
import { chromium } from '@playwright/test';
import path from 'node:path';
import os from 'node:os';
import { mkdirSync } from 'node:fs';

const base = process.env.BASE ?? 'http://127.0.0.1:3102';
const out = 'docs/evidence/halftone-app';
mkdirSync(out, { recursive: true });
const shell = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe');
const b = await chromium.launch({ executablePath: shell });
const logs = [];
const check = (n, ok, d = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}  ${d}`);

async function open(vw, vh, query = '?gov=0&preloader=0', ctxOpts = {}) {
  const ctx = await b.newContext({ viewport: { width: vw, height: vh }, ...ctxOpts });
  const p = await ctx.newPage();
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !m.text().includes('willReadFrequently') && !m.text().includes('GL Driver Message') && logs.push(`${vw}: ${m.text().slice(0, 200)}`));
  p.on('pageerror', (e) => logs.push(`${vw}: ${String(e).slice(0, 200)}`));
  await p.goto(base + '/' + query, { waitUntil: 'networkidle' });
  await p.waitForFunction(() => !!document.documentElement.dataset.lensReady);
  await p.waitForTimeout(600);
  return { ctx, p };
}
const canvasInfo = (p) => p.evaluate(() => {
  const c = document.querySelector('canvas[data-halftone]');
  if (!c) return { found: false };
  return { found: true, w: c.width, h: c.height, px: c.dataset.painted === 'true' ? 1 : 0 };
});

// 1440: mouse sobre a palavra
{
  const { ctx, p } = await open(1440, 900);
  const before = await canvasInfo(p);
  check('canvas do meio-tom existe e está vazio em repouso', before.found && before.px === 0, JSON.stringify(before));
  await p.mouse.move(300, 300);
  await p.mouse.move(520, 640, { steps: 12 });
  await p.waitForTimeout(900);
  const on = await canvasInfo(p);
  check('mouse sobre a palavra: pontos desenhados', on.px === 1, `px=${on.px}`);
  await p.screenshot({ path: `${out}/1440-palavra-P.png` });
  await p.mouse.move(760, 640, { steps: 10 });
  await p.waitForTimeout(700);
  await p.screenshot({ path: `${out}/1440-palavra-L.png` });
  await p.mouse.move(1000, 640, { steps: 10 });
  await p.waitForTimeout(700);
  await p.screenshot({ path: `${out}/1440-palavra-A.png` });
  // longe da palavra (sobre a tagline): sem pontos
  await p.mouse.move(700, 30, { steps: 12 });
  await p.waitForTimeout(900);
  const away = await canvasInfo(p);
  check('mouse longe da palavra: sem pontos (no máx. franja)', away.px === 0, `px=${away.px}`);
  await p.screenshot({ path: `${out}/1440-tagline-sem-efeito.png` });
  // sai do Hero: tudo limpo e máscara removida
  await p.evaluate(() => document.querySelector('[data-reveal-scope]').dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' })));
  await p.waitForTimeout(1200);
  const gone = await canvasInfo(p);
  const mask = await p.evaluate(() => getComputedStyle(document.querySelector('[data-lens-target="word"]')).maskImage);
  check('saiu: canvas limpo', gone.px === 0, `px=${gone.px}`);
  check('saiu: máscara da fonte removida', mask === 'none' || mask === '', mask.slice(0, 60));
  // hit-test intacto: o canvas não rouba clique/hover
  const pe = await p.evaluate(() => getComputedStyle(document.querySelector('canvas[data-halftone]')).pointerEvents);
  check('canvas com pointer-events:none', pe === 'none', pe);
  await ctx.close();
}

// link da navegação continua clicável com a lente (não pode ser afetado)
{
  const { ctx, p } = await open(1440, 900);
  const href = await p.evaluate(() => document.querySelector('[data-nav-link]')?.getAttribute('href'));
  await p.hover('[data-nav-link]');
  await p.waitForTimeout(500);
  const hit = await p.evaluate(() => { const el = document.querySelector('[data-nav-link]'); const r = el.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('[data-nav-link]') === el; });
  check('link da navegação segue sendo o alvo do clique', hit, href ?? '');
  await ctx.close();
}

// 390 (mobile, toque): lente de toque sobre a palavra
{
  const { ctx, p } = await open(390, 844, '?gov=0&preloader=0', { hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  await p.waitForTimeout(300);
  const cdp = await ctx.newCDPSession(p);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await touch('touchStart', 200, 566);
  await p.waitForTimeout(300); // lupa em repouso (antes do segurar-para-abrir de 450 ms)
  const t = await canvasInfo(p);
  check('390 toque sobre a palavra: pontos desenhados', t.px === 1, `px=${t.px}`);
  await p.screenshot({ path: `${out}/390-toque-palavra.png` });
  await touch('touchEnd', 0, 0);
  await ctx.close();
}

// reduced motion: quadro estático e sem erro
{
  const { ctx, p } = await open(1440, 900, '?gov=0&preloader=0', { reducedMotion: 'reduce' });
  await p.mouse.move(300, 300);
  await p.mouse.move(520, 640, { steps: 6 });
  await p.mouse.down();
  await p.waitForTimeout(500);
  const a = await p.screenshot({ clip: { x: 150, y: 400, width: 700, height: 420 } });
  await p.waitForTimeout(700);
  const c = await p.screenshot({ clip: { x: 150, y: 400, width: 700, height: 420 } });
  const info = await canvasInfo(p);
  check('reduced motion: pontos desenhados e quadro estático', info.px === 1 && a.equals(c), `px=${info.px}`);
  await p.screenshot({ path: `${out}/1440-reduced.png` });
  await ctx.close();
}

// sem JS: Hero aprovado, sem erro
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  const p = await ctx.newPage();
  await p.goto(base + '/', { waitUntil: 'load' });
  const h1 = await p.evaluate(() => document.querySelector('#entrance-title')?.textContent);
  check('sem JS: h1 presente', h1 === '4PLAIN', String(h1));
  await p.screenshot({ path: `${out}/1440-sem-js.png` });
  await ctx.close();
}

check('console sem erros', logs.length === 0, logs.slice(0, 3).join(' | '));
await b.close();
