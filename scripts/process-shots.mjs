// QA do M5 Process: 4 etapas (desktop e mobile), lente = prévia do resultado, rolagem real, mapa, reduced motion, sem JS. Só leitura.
import { chromium } from '@playwright/test';
import path from 'node:path';
import os from 'node:os';
import { mkdirSync } from 'node:fs';

const base = process.env.BASE ?? 'http://127.0.0.1:3102';
const out = 'docs/evidence/m5-process';
mkdirSync(out, { recursive: true });
const shell = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe');
const b = await chromium.launch({ executablePath: shell, args: ['--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const logs = [];
const check = (n, ok, d = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}  ${d}`);

async function open(vw, vh, query = '', ctxOpts = {}) {
  const ctx = await b.newContext({ viewport: { width: vw, height: vh }, ...ctxOpts });
  const p = await ctx.newPage();
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !m.text().includes('GL Driver') && !m.text().includes('ReadPixels') && logs.push(`${vw}${query}: ${m.text().slice(0, 160)}`));
  p.on('pageerror', (e) => logs.push(`${vw}${query}: ${String(e).slice(0, 160)}`));
  await p.goto(`${base}/?preloader=0&gov=0&bg=0${query}`, { waitUntil: 'networkidle' });
  await p.waitForFunction(() => !!document.documentElement.dataset.lensReady);
  await p.waitForTimeout(500);
  return { ctx, p };
}
const secTop = (p) => p.evaluate(() => document.getElementById('processo').getBoundingClientRect().top + window.scrollY);
const toProc = async (p) => { await p.evaluate(() => window.scrollTo(0, document.getElementById('processo').getBoundingClientRect().top + window.scrollY)); await p.waitForTimeout(500); };
const visibleFrame = (p) => p.evaluate(() => { const s = document.getElementById('processo'); const fr = [...s.querySelectorAll('[data-lens-layer="plain"] [data-i]')].map((f) => ({ i: f.dataset.i, o: Number(getComputedStyle(f).opacity) })); return { step: s.dataset.step ?? null, scrub: s.dataset.scrub ?? null, fr }; });

// 1. etapas fixas (desktop)
for (const n of [1, 2, 3, 4]) {
  const { ctx, p } = await open(1440, 900, `&ps=${n}`);
  await toProc(p);
  await p.waitForTimeout(500);
  await p.screenshot({ path: `${out}/1440-etapa${n}.png` });
  const v = await visibleFrame(p);
  check(`1440 etapa ${n}: só o quadro ${n} visível`, v.step === String(n) && v.fr.every((f) => (f.i === String(n) ? f.o > 0.99 : f.o < 0.01)), JSON.stringify(v));
  const h2 = await p.evaluate((i) => document.getElementById(`processo-etapa-${i}`).textContent.replace(/\s+/g, ' ').trim(), n);
  check(`1440 etapa ${n}: título`, h2 === ['DIAGNOSTICAR', 'DIRECIONAR', 'CONSTRUIR', 'REFINAR E ENTREGAR'][n - 1], h2);
  const cur = await p.evaluate(() => document.querySelector('#processo [data-lens-layer="plain"] a[aria-current]')?.textContent);
  check(`1440 etapa ${n}: "Processo" é o link atual`, cur === 'Processo', String(cur));
  await ctx.close();
}

// 2. lente = prévia do resultado (etapa 1)
{
  const { ctx, p } = await open(1440, 900, '&ps=1');
  await toProc(p);
  await p.mouse.move(700, 300);
  await p.mouse.move(1000, 450, { steps: 12 });
  await p.waitForTimeout(900);
  await p.screenshot({ path: `${out}/1440-etapa1-lente.png` });
  const r = await p.evaluate(() => { const l = document.querySelector('#processo [data-lens-layer="revealed"]'); return { vis: getComputedStyle(l).visibility, clip: l.style.clipPath.slice(0, 12), aria: l.getAttribute('aria-hidden'), inert: l.hasAttribute('inert'), lvl: [...l.querySelectorAll('[data-level]')].map((m) => m.dataset.level).join('') }; });
  check('lente do Process: camada revelada ativa, decorativa e com o motivo no nível 4', r.vis === 'visible' && r.clip.startsWith('circle') && r.aria === 'true' && r.inert && /^4+$/.test(r.lvl), JSON.stringify(r));
  await ctx.close();
}

// 3. rolagem real: pin e troca de etapa
{
  const { ctx, p } = await open(1440, 900);
  const top = await secTop(p);
  const H = await p.evaluate(() => document.getElementById('processo').offsetHeight);
  check('seção alta (pin ligado): ~5 viewports', Math.abs(H - 4500) < 5, `${H}px`);
  const span = H - 900;
  const seen = [];
  for (const f of [0.02, 0.2, 0.3, 0.45, 0.55, 0.7, 0.8, 0.98]) {
    await p.evaluate((y) => window.scrollTo(0, y), top + span * f);
    await p.waitForTimeout(450);
    const v = await visibleFrame(p);
    const stuck = await p.evaluate(() => Math.round(document.querySelector('#processo [data-lens-layer="plain"]').getBoundingClientRect().top));
    seen.push({ f, step: v.step, stuck });
  }
  console.log('rolagem real:', JSON.stringify(seen));
  check('etapas na ordem 1,1,2,2,3,3,4,4', seen.map((s) => s.step).join('') === '11223344');
  check('pin: cena presa no topo', seen.every((s) => Math.abs(s.stuck) <= 1));
  check('sem rolagem horizontal', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await ctx.close();
}

// 4. mapa (desktop)
{
  const { ctx, p } = await open(1440, 900);
  await p.evaluate(() => window.scrollTo(0, document.getElementById('processo-mapa').getBoundingClientRect().top + window.scrollY));
  await p.waitForTimeout(400);
  await p.screenshot({ path: `${out}/1440-mapa.png` });
  const info = await p.evaluate(() => { const m = document.getElementById('processo-mapa'); return { cols: m.querySelectorAll('article').length, rows: m.querySelectorAll('li').length, gates: m.querySelectorAll('article p:last-of-type').length, note: m.textContent.includes('Premissa a confirmar') }; });
  check('mapa: 4 etapas, 7 fases, sem a nota interna de premissa', info.cols === 4 && info.rows === 7 && !info.note, JSON.stringify(info));
  await ctx.close();
}

// 5. mobile 390
{
  for (const n of [1, 3, 4]) {
    const { ctx, p } = await open(390, 844, `&ps=${n}`, { hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    await toProc(p);
    await p.waitForTimeout(500);
    await p.screenshot({ path: `${out}/390-etapa${n}.png` });
    check(`390 etapa ${n}: sem rolagem horizontal`, await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    await ctx.close();
  }
  const { ctx, p } = await open(390, 844, '', { hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  await p.evaluate(() => window.scrollTo(0, document.getElementById('processo-mapa').getBoundingClientRect().top + window.scrollY));
  await p.waitForTimeout(400);
  await p.screenshot({ path: `${out}/390-mapa.png` });
  check('390 mapa: sem rolagem horizontal', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await ctx.close();
}

// 6. reduced motion: sem pin, 4 quadros empilhados
{
  const { ctx, p } = await open(1440, 900, '', { reducedMotion: 'reduce' });
  const info = await p.evaluate(() => { const s = document.getElementById('processo'); return { scrub: s.dataset.scrub ?? null, h: s.offsetHeight, ops: [...s.querySelectorAll('[data-lens-layer="plain"] [data-i]')].map((f) => Number(getComputedStyle(f).opacity)) }; });
  check('reduced motion: sem pin, 4 quadros visíveis empilhados', info.scrub === null && Math.abs(info.h - 3600) < 5 && info.ops.every((o) => o === 1), JSON.stringify(info));
  await ctx.close();
}

// 7. sem JS
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  const p = await ctx.newPage();
  await p.goto(`${base}/`, { waitUntil: 'load' });
  const info = await p.evaluate(() => { const s = document.getElementById('processo'); const t = s.querySelector('[data-lens-layer="plain"]').textContent; return { h: s.offsetHeight, all: ['DIAGNOSTICAR', 'DIRECIONAR', 'CONSTRUIR', 'ENTREGAR'].every((x) => t.includes(x)), label: s.getAttribute('aria-label') }; });
  check('sem JS: 4 etapas completas, sem pin, seção com nome', info.all && info.h > 3000 && info.label === 'Processo', JSON.stringify(info));
  await ctx.close();
}

check('console sem erros', logs.length === 0, logs.slice(0, 3).join(' | '));
await b.close();
