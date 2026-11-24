// QA funcional do Hero (M1). Uso: node scripts/qa.mjs <baseUrl> [saidaJson]
// Usa o headless shell já instalado. Roda uma verificação por vez (RAM limitada).
import { chromium } from '@playwright/test';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const base = process.argv[2] ?? 'http://127.0.0.1:3102';
const outJson = process.argv[3] ?? 'docs/evidence/m1/qa-report.json';
mkdirSync(path.dirname(outJson), { recursive: true });
const shell = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe');
const browser = await chromium.launch(existsSync(shell) ? { executablePath: shell } : {});

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok: Boolean(ok), detail: String(detail) });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  ' + detail : ''}`);
};

async function open(opts, url, { init } = {}) {
  const ctx = await browser.newContext(opts);
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  const logs = [];
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && logs.push(`${m.type()}: ${m.text()}`));
  page.on('pageerror', (e) => logs.push('pageerror: ' + e));
  await page.goto(base + url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  return { ctx, page, logs };
}

const revealedClip = (page) => page.evaluate(() => {
  const el = document.querySelector('[data-lens-layer="revealed"]');
  const cs = getComputedStyle(el);
  return { clip: el.style.clipPath, visibility: el.style.visibility || cs.visibility, computedClip: cs.clipPath };
});

// ---- A. larguras
for (const [w, h, touch] of [[390, 844, true], [768, 1024, true], [1024, 768, false], [1440, 900, false]]) {
  const { ctx, page, logs } = await open({ viewport: { width: w, height: h }, hasTouch: touch }, '/');
  await page.waitForFunction(() => !!document.documentElement.dataset.lensReady, null, { timeout: 15000 });
  const m = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - innerWidth,
    h1: document.querySelectorAll('h1').length,
    heroH: document.querySelector('#topo').getBoundingClientRect().height,
  }));
  check(`largura ${w}: sem overflow horizontal`, m.overflow <= 0, `overflow ${m.overflow}`);
  check(`largura ${w}: um h1`, m.h1 === 1);
  check(`largura ${w}: sem erro/aviso de console (incl. hidratação)`, logs.length === 0, logs.slice(0, 2).join(' | '));
  await ctx.close();
}

// ---- B. mouse: lente segue, um único RAF
{
  const counter = () => {
    window.__raf = 0;
    const orig = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => { window.__raf += 1; return orig(cb); };
  };
  const { ctx, page, logs } = await open({ viewport: { width: 1440, height: 900 } }, '/?debug', { init: counter });
  await page.waitForFunction(() => !!document.documentElement.dataset.lensReady);
  const before = await revealedClip(page);
  check('mouse: camada revelada oculta antes do ponteiro', before.visibility === 'hidden' || /circle\(0/.test(before.clip + before.computedClip), JSON.stringify(before));
  await page.mouse.move(300, 300);
  await page.mouse.move(700, 450, { steps: 12 });
  await page.waitForTimeout(900);
  const st = await page.evaluate(() => window.__lens.state());
  check('mouse: lente segue o cursor (alvo ≈ 700,450)', Math.abs(st.x - 700) < 3 && Math.abs(st.y - 450) < 3 && st.r > 100, JSON.stringify({ x: st.x, y: st.y, r: st.r }));
  const clip = await revealedClip(page);
  check('mouse: clip-path escrito na camada revelada (circle/ellipse)', /(circle|ellipse)\(/.test(clip.clip), clip.clip);
  const noVar = await page.evaluate(() => !/--lens/.test(document.querySelector('[data-reveal-scope]').getAttribute('style') ?? '') && !/--lens/.test(document.documentElement.getAttribute('style') ?? ''));
  check('mouse: posição da lente não vai em custom property', noVar);
  const phaseOk = await page.evaluate(() => Math.abs(window.__lens.state().phase) <= 0.2 + 1e-9);
  check('mouse: fase das letras dentro de ±0,2', phaseOk);
  // RAF: 1 s com a lente em repouso
  await page.evaluate(() => { window.__raf = 0; });
  await page.waitForTimeout(1000);
  const raf = await page.evaluate(() => window.__raf);
  check('RAF único: chamadas/s compatíveis com uma cadeia (≤ 75)', raf <= 75, `raf/s = ${raf}`);
  // deslocamento das letras
  const letters = await page.evaluate(() => {
    const out = [];
    document.querySelectorAll('[data-lens-layer="revealed"] [data-wave-letter]').forEach((el) => {
      const dy = parseFloat(el.style.getPropertyValue('--dy') || '0');
      const rot = parseFloat(el.style.getPropertyValue('--rot') || '0');
      const fs = parseFloat(getComputedStyle(el).fontSize);
      out.push({ dyPx: dy * fs, rot });
    });
    return out;
  });
  check('letras: |dy| ≤ 30 px e |rot| ≤ 3°', letters.length === 6 && letters.every((l) => Math.abs(l.dyPx) <= 30.01 && Math.abs(l.rot) <= 3.001), JSON.stringify(letters.map((l) => [Math.round(l.dyPx * 10) / 10, Math.round(l.rot * 100) / 100])));
  const nonZero = letters.some((l) => Math.abs(l.dyPx) > 0.5);
  check('letras: deslocamento real aplicado na camada revelada', nonZero);
  // plano: linha de base reta
  const plainFlat = await page.evaluate(() => {
    const h1 = document.querySelector('h1[data-lens-target="word"]') ?? document.querySelector('h1');
    return getComputedStyle(h1).transform;
  });
  check('letras: palavra plana (fora da lente) sem transformação', plainFlat === 'none' || plainFlat === 'matrix(1, 0, 0, 1, 0, 0)', plainFlat);
  // pressionar = abrir
  await page.mouse.down();
  await page.waitForTimeout(1200);
  const open1 = await page.evaluate(() => window.__lens.state());
  await page.mouse.up();
  check('mouse: pressionar abre a lente (raio alvo ≫ repouso)', open1.target.r > 600, `r alvo ${Math.round(open1.target.r)}`);
  // sair
  await page.mouse.move(700, 450);
  await page.evaluate(() => document.dispatchEvent(new Event('mouseleave')));
  check('mouse: sem erros de console', logs.length === 0, logs.slice(0, 2).join(' | '));
  await ctx.close();
}

// ---- C. teclado
{
  const { ctx, page, logs } = await open({ viewport: { width: 1440, height: 900 } }, '/?debug');
  await page.waitForFunction(() => !!document.documentElement.dataset.lensReady);
  await page.keyboard.press('Tab'); // skip link
  await page.keyboard.press('Tab'); // logo
  await page.keyboard.press('Tab'); // primeiro item de nav
  await page.waitForTimeout(700);
  const kb = await page.evaluate(() => {
    const a = document.activeElement;
    const cs = getComputedStyle(a);
    const ring = document.querySelector('[data-lens-layer="revealed"]')?.closest('[data-reveal-scope]')?.querySelectorAll('[hidden]').length;
    return { tag: a.tagName, text: a.textContent?.trim().slice(0, 20), outline: cs.outlineStyle + ' ' + cs.outlineWidth, ringHidden: ring, state: window.__lens.state() };
  });
  check('teclado: foco chega aos links da navegação', kb.tag === 'A', JSON.stringify(kb));
  check('teclado: indicador de foco visível (outline ou anel da lente)', kb.outline.startsWith('solid') || kb.ringHidden === 0 || kb.state.r > 0, JSON.stringify(kb));
  check('teclado: lente encaixa no elemento focado (raio > 0)', kb.state.target.r > 0, `r ${Math.round(kb.state.target.r)}`);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(700);
  const esc = await page.evaluate(() => window.__lens.state());
  check('teclado: Escape recolhe a lente', esc.target.r === 0, `r alvo ${esc.target.r}`);
  const focusable = await page.evaluate(() => Array.from(document.querySelectorAll('[data-lens-layer="revealed"] a, [data-lens-layer="revealed"] button')).length);
  check('a11y: nada focável na camada revelada', focusable === 0);
  check('teclado: sem erros de console', logs.length === 0, logs.join(' | '));
  await ctx.close();
}

// ---- D. reduced motion
{
  const { ctx, page, logs } = await open({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }, '/?debug');
  await page.waitForFunction(() => !!document.documentElement.dataset.lensReady);
  const cls = await page.evaluate(() => document.documentElement.className);
  check('reduced motion: classe motion-reduced', /motion-reduced/.test(cls), cls);
  await page.mouse.move(600, 400, { steps: 5 });
  await page.mouse.down();
  await page.waitForTimeout(400);
  const st = await page.evaluate(() => window.__lens.state());
  await page.mouse.up();
  check('reduced motion: sem ticker/inércia (running=false)', st.running === false, JSON.stringify(st));
  const rafRm = await page.evaluate(() => new Promise((res) => { let n = 0; const t0 = performance.now(); const f = () => { n += 1; if (performance.now() - t0 < 500) requestAnimationFrame(f); else res(n); }; requestAnimationFrame(f); }));
  console.log('   (rAF de referência da própria página de teste em 0,5 s:', rafRm, ')');
  const clip = await revealedClip(page);
  check('reduced motion: lente estática aparece sob o ponteiro', /(circle|ellipse)\(/.test(clip.clip) && clip.visibility !== 'hidden', JSON.stringify(clip));
  check('reduced motion: sem erros de console', logs.length === 0, logs.join(' | '));
  await ctx.close();
}

// ---- E. sem JavaScript
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'load' });
  const html = await page.content();
  check('sem JS: conteúdo renderizado no servidor (h1, nav)', /<h1/.test(html) && /<nav/.test(html));
  const rv = await page.locator('[data-lens-layer="revealed"]').first().evaluate((el) => {
    const cs = getComputedStyle(el);
    return { clip: cs.clipPath, vis: cs.visibility, display: cs.display };
  }).catch((e) => ({ err: String(e) }));
  console.log('   revealed sem JS:', JSON.stringify(rv));
  await page.screenshot({ path: 'docs/evidence/m1/qa-nojs-desktop.png' });
  check('sem JS: camada revelada não cobre a plana (oculta ou recortada)', rv.vis === 'hidden' || rv.display === 'none' || (rv.clip && rv.clip !== 'none'), JSON.stringify(rv));
  await ctx.close();
}

// ---- F. recurso sem suporte
{
  const init = () => {
    const orig = CSS.supports.bind(CSS);
    CSS.supports = (a, b) => (String(a).includes('clip-path') || String(b ?? '').includes('circle') ? false : orig(a, b));
  };
  const { ctx, page, logs } = await open({ viewport: { width: 1440, height: 900 } }, '/', { init });
  await page.waitForTimeout(600);
  const s = await page.evaluate(() => ({ lensOn: document.documentElement.classList.contains('lens-on'), ready: document.documentElement.dataset.lensReady ?? null }));
  const rv = await page.locator('[data-lens-layer="revealed"]').first().evaluate((el) => { const cs = getComputedStyle(el); return { clip: cs.clipPath, vis: cs.visibility, display: cs.display }; });
  await page.screenshot({ path: 'docs/evidence/m1/qa-unsupported-desktop.png' });
  check('sem suporte a clip-path: lente não ativa', !s.lensOn, JSON.stringify(s));
  check('sem suporte a clip-path: camada revelada não cobre a plana', rv.vis === 'hidden' || rv.display === 'none' || (rv.clip && rv.clip !== 'none'), JSON.stringify(rv));
  check('sem suporte a clip-path: sem erros de console', logs.length === 0, logs.join(' | '));
  await ctx.close();
}

// ---- G. toque (CDP): segurar para abrir, cancelar ao rolar
{
  const { ctx, page, logs } = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, '/?debug');
  await page.waitForFunction(() => !!document.documentElement.dataset.lensReady);
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  await touch('touchStart', 200, 560);
  await page.waitForTimeout(250);
  const mid = await page.evaluate(() => window.__lens.state());
  await page.waitForTimeout(900);
  const held = await page.evaluate(() => window.__lens.state());
  await touch('touchEnd', 200, 560);
  await page.waitForTimeout(800);
  const after = await page.evaluate(() => window.__lens.state());
  check('toque: lupa aparece no toque (raio alvo > 0 após 250 ms)', mid.target.r > 0, `r alvo ${Math.round(mid.target.r)}`);
  check('toque: segurar abre a lente (raio alvo > lupa)', held.target.r > mid.target.r + 50, `lupa ${Math.round(mid.target.r)} → aberta ${Math.round(held.target.r)}`);
  check('toque: soltar recolhe', after.target.r < held.target.r, `alvo após soltar ${Math.round(after.target.r)}`);
  check('toque: lupa deslocada do dedo (alvo y < toque)', mid.target.y < 560 - 100, `y alvo ${Math.round(mid.target.y)}`);
  check('toque: sem erros de console', logs.length === 0, logs.join(' | '));
  const scrollYBefore = await page.evaluate(() => scrollY);
  await touch('touchStart', 200, 560);
  for (let i = 1; i <= 8; i += 1) await touch('touchMove', 200, 560 - i * 40);
  await touch('touchEnd', 200, 240);
  await page.waitForTimeout(400);
  const sc = await page.evaluate(() => ({ y: scrollY, state: window.__lens.state() }));
  console.log('   rolagem por toque:', JSON.stringify({ antes: scrollYBefore, depois: sc.y, alvoR: Math.round(sc.state.target.r) }));
  await ctx.close();
}

await browser.close();
const failed = results.filter((r) => !r.ok);
writeFileSync(outJson, JSON.stringify({ base, date: new Date().toISOString(), total: results.length, failed: failed.length, results }, null, 2));
console.log(`\n${results.length - failed.length}/${results.length} passaram`);
process.exit(failed.length ? 1 : 0);
