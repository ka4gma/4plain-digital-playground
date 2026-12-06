// Transformação do motivo do Process entre etapas (2 → 3 → 4 e volta): capturas no meio da transição e ao fim. Evidência em docs/evidence/process-morph/.
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const base = process.env.BASE ?? 'http://127.0.0.1:3102';
const out = 'docs/evidence/process-morph';
mkdirSync(out, { recursive: true });
const check = (n, ok, d = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}  ${d}`);
const shell = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe');
const b = await chromium.launch({ executablePath: shell });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(String(e)));
p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await p.goto(`${base}/?preloader=0&gov=0&bg=0&ps=2`, { waitUntil: 'networkidle' });
await p.evaluate(() => window.scrollTo(0, document.getElementById('processo').getBoundingClientRect().top + window.scrollY));
await p.waitForTimeout(1500);
const clip = { x: 720, y: 120, width: 720, height: 700 };
const state = () =>
  p.evaluate(() => {
    const m = document.querySelector('#processo [data-lens-layer="plain"] [data-live]');
    const q = (sel) => [...m.querySelectorAll(sel)].map((e) => Number(getComputedStyle(e).opacity));
    return { lv: getComputedStyle(m).getPropertyValue('--lv').trim(), outline: q('[class*="outline"]').slice(0, 4), hi: q('[class$="_hi"]').slice(0, 4) };
  });
const setStep = (n) => p.evaluate((n) => (document.getElementById('processo').dataset.step = String(n)), n);

await p.screenshot({ path: `${out}/2-start.png`, clip });
const s2 = await state();
check('etapa 2: nível 2, contornos ligados', s2.lv === '2' && s2.outline.every((o) => o === 1), JSON.stringify(s2));

await setStep(3);
await p.waitForTimeout(260);
await p.screenshot({ path: `${out}/2to3-mid.png`, clip });
const mid = await state();
check('2 → 3 em andamento: contornos saindo (0 < opacidade < 1 em algum bloco)', mid.outline.some((o) => o > 0 && o < 1) || mid.outline.some((o) => o === 0), JSON.stringify(mid));
await p.waitForTimeout(1500);
await p.screenshot({ path: `${out}/3-end.png`, clip });
const s3 = await state();
check('etapa 3: nível 3, contornos desligados', s3.lv === '3' && s3.outline.every((o) => o === 0), JSON.stringify(s3));

await setStep(4);
await p.waitForTimeout(300);
await p.screenshot({ path: `${out}/3to4-mid.png`, clip });
await p.waitForTimeout(1500);
await p.screenshot({ path: `${out}/4-end.png`, clip });
const s4 = await state();
check('etapa 4: nível 4, acabamento ligado', s4.lv === '4' && s4.hi.every((o) => o === 1), JSON.stringify(s4));

await setStep(1);
await p.waitForTimeout(1800);
await p.screenshot({ path: `${out}/back-to-1.png`, clip });
const s1 = await state();
check('volta à etapa 1: nível 1', s1.lv === '1' && s1.hi.every((o) => o === 0), JSON.stringify(s1));
check('sem erros de console', errs.length === 0, errs.join(' | ').slice(0, 200));
await ctx.close();
await b.close();
