// QA do M6 Capabilities: quadro em queda, queda real, assentado, arrastar e soltar, mobile, reduced motion, sem JS. Só leitura.
import { chromium } from '@playwright/test';
import path from 'node:path';
import os from 'node:os';
import { mkdirSync } from 'node:fs';

const base = process.env.BASE ?? 'http://127.0.0.1:3102';
const out = 'docs/evidence/m6-capabilities';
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
  await p.waitForTimeout(400);
  return { ctx, p };
}
const toCap = (p) => p.evaluate(() => window.scrollTo(0, document.getElementById('capacidades').getBoundingClientRect().top + window.scrollY));
const chips = (p) =>
  p.evaluate(() => {
    const floor = document.querySelector('#capacidades [class*="floor"]').getBoundingClientRect();
    const stage = document.querySelector('#capacidades > div').getBoundingClientRect();
    const cs = [...document.querySelectorAll('#capacidades [data-chip]')].map((el) => {
      const r = el.getBoundingClientRect();
      return { id: el.dataset.chip, l: r.left, t: r.top, r: r.right, b: r.bottom, set: el.hasAttribute('data-set'), accent: el.hasAttribute('data-accent'), held: el.hasAttribute('data-held'), tr: el.style.transform.slice(0, 18) };
    });
    return { floorTop: floor.top, stageL: stage.left, stageR: stage.right, cs };
  });
const overlaps = (cs) => {
  let worst = 0;
  for (let i = 0; i < cs.length; i += 1)
    for (let j = i + 1; j < cs.length; j += 1) {
      const px = Math.min(cs[i].r, cs[j].r) - Math.max(cs[i].l, cs[j].l);
      const py = Math.min(cs[i].b, cs[j].b) - Math.max(cs[i].t, cs[j].t);
      if (px > 0 && py > 0) worst = Math.max(worst, Math.min(px, py));
    }
  return worst;
};

// 1. quadro em queda (congelado)
{
  const { ctx, p } = await open(1440, 900, '&cp=fall');
  await toCap(p);
  await p.waitForTimeout(700);
  await p.screenshot({ path: `${out}/1440-em-queda.png` });
  const s = await chips(p);
  check('em queda: 8 peças, nenhuma sólida, no alto', s.cs.length === 8 && s.cs.every((c) => !c.set) && s.cs.every((c) => c.b < s.floorTop - 60), JSON.stringify(s.cs.map((c) => Math.round(c.b - s.floorTop))));
  await ctx.close();
}

// 2. queda real + assentado + arrastar
{
  const { ctx, p } = await open(1440, 900);
  await toCap(p);
  await p.waitForTimeout(500);
  const mid = await chips(p);
  check('queda real: logo após entrar na tela ainda há peças soltas', mid.cs.some((c) => !c.set));
  await p.screenshot({ path: `${out}/1440-queda-meio.png` });
  await p.waitForTimeout(5000);
  const s = await chips(p);
  await p.screenshot({ path: `${out}/1440-assentado.png` });
  check('assentado: todas apoiadas (sólidas)', s.cs.every((c) => c.set), JSON.stringify(s.cs.map((c) => c.set)));
  check('assentado: nenhuma abaixo do chão (±6 px) nem fora das margens', s.cs.every((c) => c.b <= s.floorTop + 6 && c.l >= s.stageL && c.r <= s.stageR), JSON.stringify(s.cs.map((c) => Math.round(c.b - s.floorTop))));
  check('assentado: sem sobreposição relevante (<20 px, a caixa gira ±1,5°)', overlaps(s.cs) < 20, String(Math.round(overlaps(s.cs))));
  check('assentado: 2 peças em lime (Identidade visual e Motion design)', s.cs.filter((c) => c.accent).map((c) => c.id).join() === 'identidade-visual,motion-design');
  // arrastar a peça mais alta para o ar e soltar
  const top = s.cs.reduce((m, c) => (c.t < m.t ? c : m));
  const cx = (top.l + top.r) / 2;
  const cy = (top.t + top.b) / 2;
  await p.mouse.move(cx, cy);
  await p.mouse.down();
  await p.mouse.move(cx + 40, cy - 250, { steps: 8 });
  await p.waitForTimeout(200);
  const held = await chips(p);
  await p.screenshot({ path: `${out}/1440-arrastando.png` });
  check('arrastar: a peça presa fica em lime (data-held) e acompanha o ponteiro', held.cs.filter((c) => c.held).length === 1 && held.cs.find((c) => c.id === top.id).t < top.t - 150, JSON.stringify(held.cs.filter((c) => c.held).map((c) => c.id)));
  await p.mouse.up();
  await p.waitForTimeout(4500);
  const again = await chips(p);
  check('soltar: cai e volta a repousar sem sobrepor', again.cs.every((c) => c.set && c.b <= again.floorTop + 6) && overlaps(again.cs) < 20, String(Math.round(overlaps(again.cs))));
  check('sem rolagem horizontal', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await ctx.close();
}

// 3. mobile
{
  const { ctx, p } = await open(390, 844, '', { hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  await toCap(p);
  await p.waitForTimeout(6000);
  const s = await chips(p);
  await p.screenshot({ path: `${out}/390-assentado.png` });
  check('390: todas apoiadas, dentro do quadro e acima do chão', s.cs.every((c) => c.set && c.b <= s.floorTop + 6 && c.l >= s.stageL - 1 && c.r <= s.stageR + 1), JSON.stringify(s.cs.map((c) => Math.round(c.b - s.floorTop))));
  check('390: sem sobreposição relevante (<20 px, a caixa gira ±1,5°)', overlaps(s.cs) < 20, String(Math.round(overlaps(s.cs))));
  const top = s.cs.reduce((m, c) => (c.t < m.t ? c : m));
  const cx = (top.l + top.r) / 2;
  const cy = (top.t + top.b) / 2;
  await p.mouse.move(cx, cy);
  await p.mouse.down();
  await p.mouse.move(cx, cy - 150, { steps: 6 });
  await p.waitForTimeout(200);
  await p.screenshot({ path: `${out}/390-arrastando.png` });
  check('390: arrastar prende a peça (data-held)', (await chips(p)).cs.filter((c) => c.held).length === 1);
  await p.mouse.up();
  await p.waitForTimeout(3500);
  check('390: sem rolagem horizontal', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await ctx.close();
}

// 4. reduced motion: peças assentadas e estáticas
{
  const { ctx, p } = await open(1440, 900, '', { reducedMotion: 'reduce' });
  await toCap(p);
  await p.waitForTimeout(800);
  const s = await chips(p);
  check('reduced motion: assentado, sólido e sem transform inline', s.cs.every((c) => c.set && c.tr === ''), JSON.stringify(s.cs.map((c) => c.tr)));
  await p.screenshot({ path: `${out}/1440-reduced.png` });
  await ctx.close();
}

// 5. sem JS
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  const p = await ctx.newPage();
  await p.goto(`${base}/`, { waitUntil: 'load' });
  const info = await p.evaluate(() => {
    const s = document.getElementById('capacidades');
    const items = [...s.querySelectorAll('li')].map((l) => l.firstElementChild.textContent);
    return { n: items.length, title: s.querySelector('h2').textContent, first: items[0], set: [...s.querySelectorAll('[data-chip]')].every((c) => c.hasAttribute('data-set')) };
  });
  check('sem JS: título, 8 capacidades legíveis e assentadas', info.n === 8 && info.title === 'CAPACIDADES' && info.set, JSON.stringify(info));
  await ctx.close();
}

check('console sem erros', logs.length === 0, logs.slice(0, 3).join(' | '));
await b.close();
