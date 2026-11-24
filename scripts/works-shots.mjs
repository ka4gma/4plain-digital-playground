// QA do M4 Works: índice (hover), abertura em círculo, 4 obras (plano e lente), navegação, mobile, reduced motion, sem JS. Só leitura.
import { chromium } from '@playwright/test';
import path from 'node:path';
import os from 'node:os';
import { mkdirSync } from 'node:fs';

const base = process.env.BASE ?? 'http://127.0.0.1:3102';
const out = 'docs/evidence/m4-works';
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
const toWorks = (p) => p.evaluate(() => window.scrollTo(0, document.getElementById('trabalhos').getBoundingClientRect().top + window.scrollY));
const rowCenter = (p, slug) => p.evaluate((s) => { const r = document.querySelector(`#trabalhos [data-work-link][data-slug="${s}"] span`).getBoundingClientRect(); return { x: r.left + Math.min(r.width / 2, 300), y: r.top + r.height / 2 }; }, slug);
const state = (p) => p.evaluate(() => { const s = document.getElementById('trabalhos'); const dw = s.querySelector('[data-works-detail]'); return { works: s.dataset.works, open: s.dataset.open ?? null, vis: getComputedStyle(dw).visibility, clip: dw.style.clipPath, inert: dw.inert, idxInert: s.querySelector('[data-works-index]').inert, h: s.offsetHeight }; });

const slugs = ['metodo-eixo', 'bicho-de-casa', 'personal-trainer', 'bio-4plain'];

// 1. índice desktop
{
  const { ctx, p } = await open(1440, 900);
  await toWorks(p);
  await p.waitForTimeout(400);
  await p.screenshot({ path: `${out}/1440-indice.png` });
  const s0 = await state(p);
  check('índice: ligado (data-works) e obras fechadas', s0.works === 'on' && s0.open === null && s0.vis === 'hidden' && s0.inert, JSON.stringify(s0));
  const rows = await p.$$eval('#trabalhos [data-work-link]', (a) => a.map((x) => x.getAttribute('href')));
  check('índice: 4 links para as obras', rows.length === 4 && rows.every((h) => h.startsWith('#obra-')), rows.join(','));
  const c = await rowCenter(p, 'bicho-de-casa');
  await p.mouse.move(c.x - 200, c.y - 100);
  await p.mouse.move(c.x, c.y, { steps: 12 });
  await p.waitForTimeout(900);
  await p.screenshot({ path: `${out}/1440-indice-hover-bicho.png` });
  const act = await p.evaluate(() => document.querySelector('#trabalhos [data-reveal-scope="works"]').dataset.active);
  check('índice: hover em BICHO DE CASA ativa o mock na lente', act === 'bicho-de-casa', act);
  const lensD = await p.evaluate(() => { const r = document.querySelector('#trabalhos [data-reveal-scope="works"] [data-lens-overlay] > div'); return r ? Math.round(r.getBoundingClientRect().width) : null; });
  check('índice: lente encolhe para ~110 px sobre a linha', lensD !== null && Math.abs(lensD - 110) <= 8, String(lensD));
  await p.mouse.move(1000, 760, { steps: 10 });
  await p.waitForTimeout(900);
  const restD = await p.evaluate(() => { const r = document.querySelector('#trabalhos [data-reveal-scope="works"] [data-lens-overlay] > div'); return r ? Math.round(r.getBoundingClientRect().width) : null; });
  check('índice: lente de ~300 px fora das linhas', restD !== null && Math.abs(restD - 300) <= 12, String(restD));
  await ctx.close();
}

// 2. abrir cada obra (desktop), plano e com lente; próximo; voltar
{
  const { ctx, p } = await open(1440, 900);
  await toWorks(p);
  await p.waitForTimeout(300);
  for (const slug of slugs) {
    await toWorks(p);
    const c = await rowCenter(p, slug);
    await p.mouse.move(c.x, c.y);
    await p.mouse.click(c.x, c.y);
    await p.waitForTimeout(150);
    const mid = await state(p);
    await p.waitForTimeout(1500);
    const s = await state(p);
    check(`${slug}: abre em círculo (meio da animação tem clip-path) e fica aberta`, /circle\(/.test(mid.clip) && s.open === slug && s.vis === 'visible' && s.clip === '' && s.idxInert, JSON.stringify({ mid: mid.clip.slice(0, 40), open: s.open }));
    const top = await p.evaluate(() => Math.round(document.getElementById('trabalhos').getBoundingClientRect().top));
    check(`${slug}: seção alinhada ao topo`, Math.abs(top) <= 1, String(top));
    await p.mouse.move(1000, 700);
    await p.waitForTimeout(400);
    await p.screenshot({ path: `${out}/1440-${slug}-plano.png` });
    await p.mouse.move(980, 520, { steps: 10 });
    await p.waitForTimeout(900);
    await p.screenshot({ path: `${out}/1440-${slug}-lente.png` });
    const info = await p.evaluate((s) => { const a = document.getElementById(`obra-${s}`); const h = document.activeElement; return { title: a.querySelector('h2').textContent.replace(/\s+/g, ' ').trim(), focus: h && h.id, scroll: document.documentElement.scrollWidth <= window.innerWidth }; }, slug);
    check(`${slug}: título e foco no título; sem rolagem horizontal`, info.focus === `obra-${slug}-titulo` && info.scroll, JSON.stringify(info));
    if (slug === 'metodo-eixo') {
      await p.locator('#trabalhos [data-works-next]:visible').first().click();
      await p.waitForTimeout(700);
      const st = await state(p);
      check('Próximo troca para BICHO DE CASA', st.open === 'bicho-de-casa', st.open);
    }
    await p.locator('#trabalhos [data-works-back]:visible').first().click();
    await p.waitForTimeout(1300);
    const back = await state(p);
    check(`${slug}: voltar fecha e devolve o índice`, back.open === null && back.vis === 'hidden' && !back.idxInert, JSON.stringify(back));
  }
  // Esc fecha
  await toWorks(p);
  const c = await rowCenter(p, 'bio-4plain');
  await p.mouse.click(c.x, c.y);
  await p.waitForTimeout(1500);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(1300);
  check('Esc fecha a obra', (await state(p)).open === null);
  await ctx.close();
}

// 3. mobile 390
{
  const { ctx, p } = await open(390, 844, '', { hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  await toWorks(p);
  await p.waitForTimeout(500);
  await p.screenshot({ path: `${out}/390-indice.png` });
  for (const slug of slugs) {
    await toWorks(p);
    await p.evaluate((s) => document.querySelector(`#trabalhos [data-work-link][data-slug="${s}"]`).click(), slug);
    await p.waitForTimeout(1300);
    await p.screenshot({ path: `${out}/390-${slug}.png` });
    const noH = await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    check(`390 ${slug}: sem rolagem horizontal`, noH);
    await p.evaluate(() => [...document.querySelectorAll('#trabalhos [data-works-back]')].find((e) => e.offsetParent !== null).click());
    await p.waitForTimeout(1200);
  }
  await ctx.close();
}

// 4. reduced motion: abre sem animação
{
  const { ctx, p } = await open(1440, 900, '', { reducedMotion: 'reduce' });
  await toWorks(p);
  const c = await rowCenter(p, 'personal-trainer');
  await p.mouse.click(c.x, c.y);
  await p.waitForTimeout(250);
  const s = await state(p);
  check('reduced motion: abre direto, sem clip-path', s.open === 'personal-trainer' && s.clip === '' && s.vis === 'visible', JSON.stringify(s));
  await ctx.close();
}

// 5. sem JS: índice com âncoras e as 4 obras empilhadas
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  const p = await ctx.newPage();
  await p.goto(`${base}/`, { waitUntil: 'load' });
  const info = await p.evaluate(() => {
    const s = document.getElementById('trabalhos');
    const arts = [...s.querySelectorAll('[data-lens-layer="plain"] article')].map((a) => ({ id: a.id, vis: getComputedStyle(a).display !== 'none' }));
    return { n: arts.length, allVisible: arts.every((a) => a.vis), ids: arts.map((a) => a.id).join(','), h: s.offsetHeight };
  });
  check('sem JS: 4 obras acessíveis (empilhadas) e âncoras do índice', info.n === 4 && info.allVisible && info.h > 3000, JSON.stringify(info));
  await p.screenshot({ path: `${out}/1440-sem-js.png`, fullPage: false });
  await ctx.close();
}

check('console sem erros', logs.length === 0, logs.slice(0, 3).join(' | '));
await b.close();
