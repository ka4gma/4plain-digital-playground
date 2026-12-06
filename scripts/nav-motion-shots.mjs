// QA do M8: scroll spy, âncoras (íris e rolagem suave), cascata do Process, impressão, CTA magnético (EXPECT=full). Só leitura.
import { chromium } from '@playwright/test';
import path from 'node:path';
import os from 'node:os';
import { mkdirSync } from 'node:fs';

const base = process.env.BASE ?? 'http://127.0.0.1:3102';
const expect = process.env.EXPECT ?? 'none';
const out = 'docs/evidence/m8-motion';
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
const top = (p, id) => p.evaluate((i) => Math.round(document.getElementById(i).getBoundingClientRect().top), id);
const spy = (p) => p.evaluate(() => document.documentElement.dataset.spy ?? null);

if (expect === 'none') {
  // 1. scroll spy + sublinhado por scaleX
  {
    const { ctx, p } = await open(1440, 900);
    const res = [];
    for (const [id, want] of [['topo', ''], ['trabalhos', 'trabalhos'], ['processo', 'processo']]) {
      await p.evaluate((i) => window.scrollTo(0, document.getElementById(i).getBoundingClientRect().top + window.scrollY + 40), id);
      await p.waitForTimeout(500);
      res.push([id, await spy(p), want]);
    }
    check('scroll spy: topo, Trabalhos e Processo', res.every(([, got, want]) => got === want), JSON.stringify(res));
    await p.evaluate(() => window.scrollTo(0, document.getElementById('trabalhos').getBoundingClientRect().top + window.scrollY));
    await p.waitForTimeout(500);
    const tr = await p.evaluate(() => { const a = document.querySelector('#trabalhos [data-lens-layer="plain"] a[href="#trabalhos"]'); const o = document.querySelector('#trabalhos [data-lens-layer="plain"] a[href="#processo"]'); return { on: getComputedStyle(a, '::after').transform, off: getComputedStyle(o, '::after').transform }; });
    check('sublinhado do link ativo: scaleX(1) e os outros scaleX(0)', tr.on === 'matrix(1, 0, 0, 1, 0, 0)' && /^matrix\(0, /.test(tr.off), JSON.stringify(tr));
    await ctx.close();
  }

  // 2. âncora distante: íris
  {
    const { ctx, p } = await open(1440, 900);
    const before = await p.evaluate(() => window.scrollY);
    await p.click('a[href="#contato"][data-nav-link]');
    await p.waitForTimeout(250);
    const mid = await p.evaluate(() => { const o = [...document.body.children].find((c) => c.style.zIndex === '90'); return o ? { clip: o.style.clipPath.slice(0, 14), bg: getComputedStyle(o).backgroundColor } : null; });
    await p.screenshot({ path: `${out}/1440-iris-cobrindo.png` });
    check('âncora distante: disco lime cresce a partir do link (íris)', mid !== null && mid.clip.startsWith('circle(') && mid.bg === 'rgb(203, 211, 47)', JSON.stringify(mid));
    await p.waitForTimeout(1500);
    const after = await p.evaluate(() => ({ y: Math.round(document.getElementById('contato').getBoundingClientRect().top), hash: location.hash, focus: document.activeElement?.id, ov: [...document.body.children].some((c) => c.style.zIndex === '90') }));
    check('âncora distante: chega em #contato, hash e foco na seção, íris removida', Math.abs(after.y) <= 2 && after.hash === '#contato' && after.focus === 'contato' && !after.ov, JSON.stringify({ before, ...after }));
    await ctx.close();
  }

  // 3. âncora próxima: rolagem suave, sem íris
  {
    const { ctx, p } = await open(1440, 900);
    await p.evaluate(() => window.scrollTo(0, document.getElementById('trabalhos').getBoundingClientRect().top + window.scrollY));
    await p.waitForTimeout(500);
    await p.click('#trabalhos [data-lens-layer="plain"] a[href="#processo"]');
    await p.waitForTimeout(150);
    const ov = await p.evaluate(() => [...document.body.children].some((c) => c.style.zIndex === '90'));
    await p.waitForTimeout(2200);
    const y = await top(p, 'processo');
    check('âncora a 1 viewport: rolagem suave, sem íris', !ov && Math.abs(y) <= 2, JSON.stringify({ ov, y }));
    await ctx.close();
  }

  // 4. reduced motion: salto direto
  {
    const { ctx, p } = await open(1440, 900, '', { reducedMotion: 'reduce' });
    await p.click('a[href="#contato"][data-nav-link]');
    await p.waitForTimeout(300);
    const y = await top(p, 'contato');
    check('reduced motion: âncora salta direto, sem íris', Math.abs(y) <= 2 && !(await p.evaluate(() => [...document.body.children].some((c) => c.style.zIndex === '90'))), String(y));
    await ctx.close();
  }

  // 5. cascata do Process
  {
    const { ctx, p } = await open(1440, 900, '&ps=3');
    await p.evaluate(() => window.scrollTo(0, document.getElementById('processo').getBoundingClientRect().top + window.scrollY));
    await p.waitForTimeout(1200);
    const d = await p.evaluate(() => {
      const m = document.querySelector('#processo [data-lens-layer="plain"] [data-live]');
      const layers = [...m.querySelectorAll('[class*="outline"]')].slice(0, 8).map((i) => [getComputedStyle(i).transitionDelay, getComputedStyle(i).transitionDuration]);
      return { lv: getComputedStyle(m).getPropertyValue('--lv').trim(), layers };
    });
    check('Process: motivo vivo no nível da etapa; cascata de 40 ms entre blocos, 560 ms', d.lv === '3' && d.layers.length === 8 && d.layers[0][0] === '0s' && Math.abs(parseFloat(d.layers[4][0]) - 0.16) < 0.01 && d.layers.every((x) => x[1] === '0.56s'), JSON.stringify(d));
    await ctx.close();
  }

  // 6. impressão: estado plano, sem lente, sem pin
  {
    const { ctx, p } = await open(1440, 900);
    await p.emulateMedia({ media: 'print' });
    const r = await p.evaluate(() => {
      const rev = document.querySelector('#processo [data-lens-layer="revealed"]');
      const proc = document.getElementById('processo');
      const frames = [...proc.querySelectorAll('[data-lens-layer="plain"] [data-i]')].map((f) => getComputedStyle(f).position);
      return { rev: getComputedStyle(rev).display, lime: getComputedStyle(document.querySelector('#contato [data-lime]')).display, canvas: getComputedStyle(document.querySelector('canvas[data-halftone]')).display, h: Math.round(proc.getBoundingClientRect().height), frames, bg: getComputedStyle(document.body).backgroundColor };
    });
    check('impressão: sem camada revelada, sem lime, sem canvas, quadros em sequência, fundo branco', r.rev === 'none' && r.lime === 'none' && r.canvas === 'none' && r.frames.every((f) => f === 'relative') && r.h < 4600 && r.bg === 'rgb(255, 255, 255)', JSON.stringify(r));
    await ctx.close();
  }
} else {
  // 7. CTA magnético (build com contato de teste)
  const { ctx, p } = await open(1440, 900, '&cv=1');
  await p.evaluate(() => window.scrollTo(0, document.getElementById('contato').getBoundingClientRect().top + window.scrollY));
  await p.waitForTimeout(500);
  const r0 = await p.evaluate(() => { const r = document.querySelector('#contato [data-cta]').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
  await p.mouse.move(r0.x + r0.w + 90, r0.y + r0.h / 2);
  await p.mouse.move(r0.x + r0.w + 70, r0.y + r0.h / 2, { steps: 6 });
  await p.waitForTimeout(700);
  const near = await p.evaluate(() => document.querySelector('#contato [data-cta]').style.transform);
  const m = /translate3d\((-?[\d.]+)px, (-?[\d.]+)px/.exec(near);
  check('CTA magnético: ponteiro a 70 px desloca o botão para ele (≤ 12 px)', m && parseFloat(m[1]) > 1 && parseFloat(m[1]) <= 12.01, near);
  await p.mouse.move(r0.x + r0.w + 400, r0.y - 300, { steps: 6 });
  await p.waitForTimeout(1200);
  const far = await p.evaluate(() => document.querySelector('#contato [data-cta]').style.transform);
  check('CTA magnético: longe do botão ele volta ao lugar', far === '', far);
  await ctx.close();
}

check('console sem erros', logs.length === 0, logs.slice(0, 3).join(' | '));
await b.close();
