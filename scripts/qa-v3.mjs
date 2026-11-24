// QA do Hero V3: remoções, cabeçalho, indicador de scroll, interseção lente × links, teclado, mobile.
// Uso: node scripts/qa-v3.mjs <baseUrl> [saidaJson]
import { chromium } from '@playwright/test';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const base = process.argv[2] ?? 'http://127.0.0.1:3102';
const outJson = process.argv[3] ?? 'docs/evidence/v3/qa-v3-report.json';
mkdirSync(path.dirname(outJson), { recursive: true });
const shell = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe');
const browser = await chromium.launch(existsSync(shell) ? { executablePath: shell } : {});

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok: Boolean(ok), detail: String(detail) });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  ' + detail : ''}`);
};

async function open(opts, url) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  const logs = [];
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && logs.push(`${m.type()}: ${m.text()}`));
  page.on('pageerror', (e) => logs.push('pageerror: ' + e));
  await page.goto(base + url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => !!document.documentElement.dataset.lensReady);
  return { ctx, page, logs };
}

const over = (page) => page.evaluate(() => Array.from(document.querySelectorAll('[data-lens-layer="plain"] nav a')).map((a) => a.dataset.lensOver === 'true'));

// ---- A. desktop 1440
{
  const { ctx, page, logs } = await open({ viewport: { width: 1440, height: 900 } }, '/?debug');
  const txt = await page.evaluate(() => document.body.innerText);
  check('texto de instrução da lente removido', !/passe o cursor|segure para abrir|toque e arraste/i.test(txt));
  check('indicador "ROLE" removido', !/\bROLE\b/i.test(txt));
  const sym = await page.evaluate(() => document.querySelectorAll('svg[viewBox="0 0 818 531"]').length);
  check('símbolo gigante removido; só o logotipo do cabeçalho (1 por camada)', sym === 2, `svgs 4P: ${sym}`);

  const cue = await page.evaluate(() => {
    const p = document.querySelector('[data-lens-layer="plain"] [data-scroll-cue]');
    const a = p.querySelector('svg');
    const cs = getComputedStyle(a);
    return { text: p.textContent.trim(), anim: cs.animationName, dur: cs.animationDuration };
  });
  check('indicador "SCROLL PARA EXPLORAR" com seta animada', /scroll para explorar/i.test(cue.text) && cue.anim !== 'none', JSON.stringify(cue));

  const hdr = await page.evaluate(() => {
    const h = document.querySelector('[data-lens-layer="plain"] [class*="header"]');
    const a = document.querySelector('[data-lens-layer="plain"] nav a');
    const ra = document.querySelector('[data-lens-layer="revealed"] [class*="link"]');
    return { bg: getComputedStyle(h).backgroundColor, link: getComputedStyle(a).color, font: getComputedStyle(a).fontFamily.slice(0, 60), revLink: getComputedStyle(ra).color };
  });
  check('cabeçalho #050505 e links lime #cbd32f (camada plana)', hdr.bg === 'rgb(5, 5, 5)' && hdr.link === 'rgb(203, 211, 47)', JSON.stringify(hdr));
  check('link na camada revelada em #050505', hdr.revLink === 'rgb(5, 5, 5)', hdr.revLink);
  check('links em Poppins', /poppins/i.test(hdr.font), hdr.font);

  const links = await page.evaluate(() => Array.from(document.querySelectorAll('[data-lens-layer="plain"] nav a')).map((a) => { const r = a.getBoundingClientRect(); return { href: a.getAttribute('href'), x: r.left + r.width / 2, y: r.top + r.height / 2 }; }));
  for (const [i, l] of links.entries()) {
    await page.mouse.move(l.x - 60, l.y + 80);
    await page.mouse.move(l.x, l.y, { steps: 6 });
    await page.waitForTimeout(800);
    const o = await over(page);
    const st = await page.evaluate(() => window.__lens.state());
    // sem enquadramento: a lente fica no cursor, com o raio de repouso (160 a 1440)
    check(`lente sobre ${l.href}: segue o cursor (sem snap) e raio de repouso`, Math.abs(st.x - l.x) < 2 && Math.abs(st.y - l.y) < 2 && Math.abs(st.r - 160) < 3, JSON.stringify({ x: st.x, y: st.y, r: st.r }));
    check(`lente sobre ${l.href}: o link sob a lente liga; links fora do alcance ficam lime`, o[i] && links.every((_, j) => Math.abs(j - i) < 2 || !o[j]), JSON.stringify(o));
    const al = await page.evaluate((idx) => {
      const pl = document.querySelectorAll('[data-lens-layer="plain"] nav a')[idx].getBoundingClientRect();
      const rv = document.querySelectorAll('[data-lens-layer="revealed"] [data-nav-copy]')[idx].getBoundingClientRect();
      return { dl: rv.left - pl.left, dr: rv.right - pl.right, dt: rv.top - pl.top, db: rv.bottom - pl.bottom };
    }, i);
    check(`lente sobre ${l.href}: texto revelado coincide com o plano (≤ 0,6 px)`, Object.values(al).every((v) => Math.abs(v) <= 0.6), JSON.stringify(al));
  }
  await page.mouse.move(700, 600, { steps: 10 });
  await page.waitForTimeout(900);
  check('lente fora do cabeçalho: nenhum link "over"', (await over(page)).every((v) => !v), JSON.stringify(await over(page)));

  await page.mouse.move(900, 48);
  for (const x of [1000, 1150, 1300, 1400, 1250, 1050, 950]) await page.mouse.move(x, 48);
  await page.mouse.move(links[3].x, links[3].y);
  await page.waitForTimeout(900);
  check('movimento rápido: estado final correto (CONTATO e o vizinho sob o raio)', JSON.stringify(await over(page)) === JSON.stringify([false, false, true, true]), JSON.stringify(await over(page)));

  for (const l of links) {
    await page.mouse.move(l.x, l.y, { steps: 4 });
    await page.waitForTimeout(500);
    await page.mouse.click(l.x, l.y);
    await page.waitForTimeout(150);
    const h = await page.evaluate(() => location.hash);
    check(`clique em ${l.href} com a lente sobre o link`, h === l.href, h);
  }

  // Flicker: vibração de 1 px com a borda da lente sobre a borda do link.
  await page.mouse.move(700, 600, { steps: 6 });
  await page.waitForTimeout(800);
  await page.evaluate(() => {
    window.__flips = 0;
    new MutationObserver((m) => { window.__flips += m.length; }).observe(document.querySelector('[data-lens-layer="plain"] nav'), { attributes: true, attributeFilter: ['data-lens-over'], subtree: true });
  });
  const l0 = await page.evaluate(() => { const r = document.querySelector('[data-lens-layer="plain"] nav a').getBoundingClientRect(); return { right: r.right }; });
  const rest = 160;
  await page.mouse.move(l0.right + rest - 2, 6, { steps: 4 });
  await page.waitForTimeout(900);
  await page.evaluate(() => { window.__flips = 0; });
  for (let i = 0; i < 40; i += 1) {
    await page.mouse.move(l0.right + rest - 2 + (i % 2 ? 1 : -1), 6 + (i % 3));
    await page.waitForTimeout(12);
  }
  const flips = await page.evaluate(() => window.__flips);
  check('sem flicker na borda (≤ 3 mudanças em 40 vibrações de 1 px)', flips <= 3, `mudanças ${flips}`);
  check('desktop: sem erros de console', logs.length === 0, logs.slice(0, 2).join(' | '));
  await ctx.close();
}

// ---- B. teclado, com e sem reduced motion
for (const rm of [false, true]) {
  const { ctx, page, logs } = await open({ viewport: { width: 1440, height: 900 }, reducedMotion: rm ? 'reduce' : 'no-preference' }, '/?debug');
  for (let i = 0; i < 4; i += 1) await page.keyboard.press('Tab');
  await page.waitForTimeout(900);
  const k = await page.evaluate(() => ({ focus: document.activeElement.getAttribute('href'), over: Array.from(document.querySelectorAll('[data-lens-layer="plain"] nav a')).map((a) => a.dataset.lensOver === 'true') }));
  const tag = rm ? ' + reduced motion' : '';
  check(`teclado${tag}: foco em ${k.focus} acende só o link focado`, k.focus === '#processo' && JSON.stringify(k.over) === JSON.stringify([false, true, false, false]), JSON.stringify(k));
  if (rm) {
    const arr = await page.evaluate(() => getComputedStyle(document.querySelector('[data-lens-layer="plain"] [data-scroll-cue] svg')).animationName);
    check('reduced motion: seta do indicador sem animação', arr === 'none', arr);
  }
  check(`teclado${tag}: sem erros de console`, logs.length === 0, logs.join(' | '));
  await ctx.close();
}

// ---- C. mobile 390
{
  const { ctx, page, logs } = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, '/?debug');
  const m = await page.evaluate(() => {
    const r = document.querySelector('[data-lens-layer="plain"] summary').getBoundingClientRect();
    const c = document.querySelector('[data-lens-layer="plain"] [data-scroll-cue]').getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, cue: { l: c.left, b: c.bottom, w: c.width }, ow: document.documentElement.scrollWidth - innerWidth };
  });
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  await touch('touchStart', m.x, m.y + 144);
  await page.waitForTimeout(400);
  const o = await page.evaluate(() => document.querySelector('[data-lens-layer="plain"] summary').dataset.lensOver);
  await touch('touchEnd', 0, 0);
  await page.waitForTimeout(800);
  const o2 = await page.evaluate(() => document.querySelector('[data-lens-layer="plain"] summary').dataset.lensOver);
  check('mobile: lupa sobre "Menu" (sem hover)', o === 'true', String(o));
  check('mobile: lupa sai, Menu volta ao normal', o2 === 'false', String(o2));
  check('mobile: indicador de scroll dentro da grade e da tela', m.cue.l >= 19 && m.cue.l + m.cue.w <= 372 && m.cue.b <= 844, JSON.stringify(m.cue));
  check('mobile: sem overflow horizontal', m.ow <= 0, String(m.ow));
  check('mobile: sem erros de console', logs.length === 0, logs.join(' | '));
  await ctx.close();
}

// ---- D. larguras 1024 e 768: links acessíveis e sem overflow
for (const [w, h, touchOn] of [[1024, 768, false], [768, 1024, true]]) {
  const { ctx, page, logs } = await open({ viewport: { width: w, height: h }, hasTouch: touchOn }, '/?debug');
  const m = await page.evaluate(() => ({ ow: document.documentElement.scrollWidth - innerWidth, n: document.querySelectorAll('[data-lens-layer="plain"] nav a').length, vis: Array.from(document.querySelectorAll('[data-lens-layer="plain"] nav a')).every((a) => { const r = a.getBoundingClientRect(); return r.right <= innerWidth && r.left >= 0 && r.width > 0; }) }));
  check(`${w}: quatro links visíveis dentro da tela, sem overflow`, m.n === 4 && m.vis && m.ow <= 0, JSON.stringify(m));
  check(`${w}: sem erros de console`, logs.length === 0, logs.join(' | '));
  await ctx.close();
}

// ---- E. tablet 768: lupa não escurece links vizinhos
{
  const { ctx, page, logs } = await open({ viewport: { width: 768, height: 1024 }, hasTouch: true }, '/?debug');
  const links = await page.evaluate(() => Array.from(document.querySelectorAll('[data-lens-layer="plain"] nav a')).map((a) => { const r = a.getBoundingClientRect(); return { href: a.getAttribute('href'), x: r.left + r.width / 2, y: r.top + r.height / 2 }; }));
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  const radii = [];
  for (const [i, l] of links.entries()) {
    await touch('touchStart', l.x, l.y + 144);
    await page.waitForTimeout(420);
    const o = await over(page);
    const st = await page.evaluate(() => window.__lens.state());
    radii.push(st.target.r);
    await touch('touchEnd', 0, 0);
    await page.waitForTimeout(800);
    check(`768: lupa sobre ${l.href} liga só esse link`, JSON.stringify(o) === JSON.stringify(links.map((_, j) => j === i)), `${JSON.stringify(o)} raio ${Math.round(st.target.r)}`);
  }
  check('768: raio da lupa ≤ 60 px (folga entre links)', radii.every((r) => r > 40 && r <= 60), JSON.stringify(radii.map(Math.round)));
  check('768: sem erros de console', logs.length === 0, logs.join(' | '));
  await ctx.close();
}

await browser.close();
const failed = results.filter((r) => !r.ok);
writeFileSync(outJson, JSON.stringify({ base, date: new Date().toISOString(), total: results.length, failed: failed.length, results }, null, 2));
console.log(`\n${results.length - failed.length}/${results.length} passaram`);
process.exit(failed.length ? 1 : 0);
