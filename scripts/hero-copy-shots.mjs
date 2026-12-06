// Hero com a nova frase: confere texto nas duas camadas, quebra de linha e overflow em 1440 e 390. Evidência em docs/evidence/hero-copy/.
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const base = process.env.BASE ?? 'http://127.0.0.1:3102';
const out = 'docs/evidence/hero-copy';
mkdirSync(out, { recursive: true });
const check = (n, ok, d = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}  ${d}`);
const shell = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe');
const b = await chromium.launch({ executablePath: shell });
for (const [vw, vh, tag, opts] of [[1440, 900, '1440', {}], [390, 844, '390', { hasTouch: true, isMobile: true, deviceScaleFactor: 2 }]]) {
  const ctx = await b.newContext({ viewport: { width: vw, height: vh }, ...opts });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto(`${base}/?preloader=0&gov=0`, { waitUntil: 'networkidle' });
  await p.waitForTimeout(2000);
  const info = await p.evaluate(() => {
    const els = Array.from(document.querySelectorAll('[data-hero-desc]'));
    return els.map((e) => {
      const r = e.getBoundingClientRect();
      const lh = parseFloat(getComputedStyle(e).lineHeight);
      return { text: e.textContent, x: Math.round(r.x), right: Math.round(r.right), lines: Math.round(r.height / lh), inert: !!e.closest('[inert]') };
    });
  });
  check(`${tag}: texto novo nas duas camadas`, info.length === 2 && info.every((i) => i.text === 'Não criamos artes, resolvemos problemas'), JSON.stringify(info));
  // A camada revelada (inert) tem scale 1.05 por desenho (zoom da lente) e é recortada pelo clip-path: só a camada plana precisa caber na tela.
  const plain = info.filter((i) => !i.inert);
  check(`${tag}: camada plana dentro da tela`, plain.every((i) => i.x >= 0 && i.right <= vw), JSON.stringify(plain.map((i) => [i.x, i.right, i.lines])));
  const cx = await p.evaluate(() => {
    const e = document.querySelector('[data-hero-desc]:not([inert] *)');
    const range = document.createRange();
    range.selectNodeContents(e);
    const rects = Array.from(range.getClientRects());
    return rects.map((r) => Math.round(r.x + r.width / 2));
  });
  check(`${tag}: frase centralizada (centro de cada linha = centro da tela)`, cx.length > 0 && cx.every((c) => Math.abs(c - vw / 2) <= 2), JSON.stringify(cx));
  check(`${tag}: sem rolagem horizontal`, !(await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)));
  const old = await p.evaluate(() => document.body.innerText.includes('Quer crescer'));
  check(`${tag}: frase antiga ausente`, !old);
  await p.screenshot({ path: `${out}/${tag}-hero.png` });
  check(`${tag}: sem erros de console`, errs.length === 0, errs.join(' | ').slice(0, 200));
  await ctx.close();
}
await b.close();
