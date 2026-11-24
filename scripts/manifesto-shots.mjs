// QA do M3 Manifesto: estados 12/55/100 % (desktop) e 20/100 % (mobile), rolagem real, lente, reduced motion, sem JS. Só leitura.
import { chromium } from '@playwright/test';
import path from 'node:path';
import os from 'node:os';
import { mkdirSync } from 'node:fs';

const base = process.env.BASE ?? 'http://127.0.0.1:3102';
const out = 'docs/evidence/m3-manifesto';
mkdirSync(out, { recursive: true });
const shell = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe');
const b = await chromium.launch({ executablePath: shell, args: ['--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const logs = [];
const check = (n, ok, d = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}  ${d}`);

async function open(vw, vh, query, ctxOpts = {}) {
  const ctx = await b.newContext({ viewport: { width: vw, height: vh }, ...ctxOpts });
  const p = await ctx.newPage();
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !m.text().includes('GL Driver') && logs.push(`${vw}${query}: ${m.text().slice(0, 160)}`));
  p.on('pageerror', (e) => logs.push(`${vw}${query}: ${String(e).slice(0, 160)}`));
  await p.goto(`${base}/?preloader=0&gov=0${query}`, { waitUntil: 'networkidle' });
  await p.waitForFunction(() => !!document.documentElement.dataset.lensReady);
  await p.waitForTimeout(500);
  return { ctx, p };
}
const sectionTop = (p) => p.evaluate(() => document.getElementById('manifesto').getBoundingClientRect().top + window.scrollY);
const litState = (p) => p.evaluate(() => {
  const ws = [...document.querySelectorAll('#manifesto [data-lens-layer="plain"] [data-w]')];
  const v = ws.map((w) => Number(w.style.getPropertyValue('--lit') || '1'));
  return { n: ws.length, full: v.filter((x) => x >= 0.995).length, partial: v.filter((x) => x > 0.005 && x < 0.995).length, scrub: document.getElementById('manifesto').dataset.scrub, p: document.getElementById('manifesto').style.getPropertyValue('--p') };
});

// 1. desktop: estados fixos pelo parâmetro ?mp
for (const [mp, tag] of [[0.12, '12'], [0.56, '55'], [1, '100']]) {
  const { ctx, p } = await open(1440, 900, `&mp=${mp}`);
  await p.evaluate(() => window.scrollTo(0, document.getElementById('manifesto').getBoundingClientRect().top + window.scrollY));
  await p.waitForTimeout(400);
  const s = await litState(p);
  await p.screenshot({ path: `${out}/1440-${tag}.png` });
  const expected = { 12: 3, 55: 14, 100: 25 }[tag];
  check(`1440 ${tag} %: ${expected} palavras acesas`, s.full === expected && s.scrub === 'on', JSON.stringify(s));
  await ctx.close();
}

// 2. rolagem real: pin, monotonia, contagem
{
  const { ctx, p } = await open(1440, 900, '');
  const top = await sectionTop(p);
  const H = await p.evaluate(() => document.getElementById('manifesto').offsetHeight);
  check('seção alta (pin ligado): ~4 viewports', Math.abs(H - 3600) < 5, `${H}px`);
  const span = H - 900;
  const seen = [];
  for (const f of [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1]) {
    await p.evaluate((y) => window.scrollTo(0, y), top + span * f);
    await p.waitForTimeout(350);
    const s = await litState(p);
    const rect = await p.evaluate(() => document.querySelector('#manifesto [data-lens-layer="plain"]').getBoundingClientRect().top);
    seen.push({ f, full: s.full, partial: s.partial, stickyTop: Math.round(rect) });
  }
  console.log('rolagem real:', JSON.stringify(seen));
  check('palavras acesas só crescem com a rolagem', seen.every((s, i) => i === 0 || s.full >= seen[i - 1].full));
  check('pin: a cena fica presa no topo durante a rolagem', seen.slice(0, 6).every((s) => Math.abs(s.stickyTop) <= 1), seen.map((s) => s.stickyTop).join(','));
  check('fim da rolagem: tudo aceso', seen.at(-1).full === 25);
  const noH = await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  check('sem rolagem horizontal', noH);
  await ctx.close();
}

// 3. lente = leitura antecipada (texto aceso dentro dela, mesmo com o scroll em 0 %)
{
  const { ctx, p } = await open(1440, 900, '&mp=0');
  await p.evaluate(() => window.scrollTo(0, document.getElementById('manifesto').getBoundingClientRect().top + window.scrollY));
  await p.waitForTimeout(300);
  await p.mouse.move(300, 300);
  await p.mouse.move(820, 430, { steps: 12 });
  await p.waitForTimeout(900);
  await p.screenshot({ path: `${out}/1440-0-com-lente.png` });
  const r = await p.evaluate(() => { const l = document.querySelector('#manifesto [data-lens-layer="revealed"]'); return { vis: getComputedStyle(l).visibility, clip: l.style.clipPath.slice(0, 20), aria: l.getAttribute('aria-hidden'), inert: l.hasAttribute('inert') }; });
  check('lente do Manifesto ativa (camada revelada visível, aria-hidden, inert)', r.vis === 'visible' && r.clip.startsWith('circle') && r.aria === 'true' && r.inert, JSON.stringify(r));
  await ctx.close();
}

// 4. mobile 390: 20 % e 100 %
for (const [mp, tag] of [[0.2, '20'], [1, '100']]) {
  const { ctx, p } = await open(390, 844, `&mp=${mp}`, { hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  await p.evaluate(() => window.scrollTo(0, document.getElementById('manifesto').getBoundingClientRect().top + window.scrollY));
  await p.waitForTimeout(500);
  const s = await litState(p);
  await p.screenshot({ path: `${out}/390-${tag}.png` });
  const expected = { 20: 5, 100: 25 }[tag];
  check(`390 ${tag} %: ${expected} palavras acesas`, s.full === expected, JSON.stringify(s));
  const noH = await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  check(`390 ${tag} %: sem rolagem horizontal`, noH);
  await ctx.close();
}

// 5. reduced motion: sem pin, texto todo aceso
{
  const { ctx, p } = await open(1440, 900, '', { reducedMotion: 'reduce' });
  const info = await p.evaluate(() => ({ scrub: document.getElementById('manifesto').dataset.scrub ?? null, h: document.getElementById('manifesto').offsetHeight, lit: [...document.querySelectorAll('#manifesto [data-lens-layer="plain"] [data-w]')].every((w) => !w.style.getPropertyValue('--lit')) }));
  check('reduced motion: sem pin e texto todo aceso', info.scrub === null && info.h <= 1000 && info.lit, JSON.stringify(info));
  await p.evaluate(() => window.scrollTo(0, document.getElementById('manifesto').getBoundingClientRect().top + window.scrollY));
  await p.waitForTimeout(300);
  await p.screenshot({ path: `${out}/1440-reduced.png` });
  await ctx.close();
}

// 6. sem JS: texto completo e acessível, sem pin
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  const p = await ctx.newPage();
  await p.goto(`${base}/`, { waitUntil: 'load' });
  const info = await p.evaluate(() => {
    const s = document.getElementById('manifesto');
    const plain = s.querySelector('[data-lens-layer="plain"]');
    return { h: s.offsetHeight, text: plain.textContent.replace(/\s+/g, ' ').includes('TODO NEGÓCIO TEM VALOR. POUCOS SÃO VISTOS POR INTEIRO.'), label: s.getAttribute('aria-label') };
  });
  check('sem JS: texto completo, sem pin, seção com nome', info.h <= 1000 && info.text && info.label === 'Manifesto', JSON.stringify(info));
  await ctx.close();
}

// 7. o Hero continua intacto (lente + meio-tom)
{
  const { ctx, p } = await open(1440, 900, '');
  await p.mouse.move(300, 300);
  await p.mouse.move(700, 450, { steps: 10 });
  await p.waitForTimeout(700);
  const painted = await p.evaluate(() => document.querySelector('canvas[data-halftone]')?.dataset.painted);
  check('Hero: lente e meio-tom seguem funcionando', painted === 'true', String(painted));
  await ctx.close();
}

check('console sem erros', logs.length === 0, logs.slice(0, 3).join(' | '));
await b.close();
