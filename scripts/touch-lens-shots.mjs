// QA da lupa no toque (390): passeia sozinha só como demonstração (uma vez por cena, 7 s), depois some e deixa o texto à vista;
// solta do dedo some e não volta sozinha. Só leitura.
import { chromium } from '@playwright/test';
import path from 'node:path';
import os from 'node:os';
import { mkdirSync } from 'node:fs';

const base = process.env.BASE ?? 'http://127.0.0.1:3102';
const out = 'docs/evidence/touch-lens';
mkdirSync(out, { recursive: true });
const shell = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe');
const b = await chromium.launch({ executablePath: shell, args: ['--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const logs = [];
const check = (n, ok, d = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}  ${d}`);
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const p = await ctx.newPage();
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !m.text().includes('GL Driver') && !m.text().includes('ReadPixels') && logs.push(m.text().slice(0, 160)));
p.on('pageerror', (e) => logs.push(String(e)));
const ring = (sel) => p.evaluate((s) => { const r = document.querySelector(`${s} [data-lens-overlay] > div`); return r && !r.hidden ? Math.round(r.getBoundingClientRect().width) : 0; }, sel);

await p.goto(`${base}/?preloader=0&gov=0`, { waitUntil: 'networkidle' });
await p.waitForFunction(() => !!document.documentElement.dataset.lensReady);
await p.waitForTimeout(3500);
const demo = await ring('#topo');
check('Hero: demonstração roda (lupa ~168 px aos ~3,5 s)', Math.abs(demo - 168) <= 12, String(demo));
await p.screenshot({ path: `${out}/390-hero-demo.png` });
await p.waitForTimeout(8000);
const after = await ring('#topo');
check('Hero: passados 7 s da demonstração a lupa some', after < 20, String(after));
await p.screenshot({ path: `${out}/390-hero-depois.png` });

// toque: aparece acima do dedo; ao soltar, some e não volta sozinha
const cdp = await ctx.newCDPSession(p);
await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 600 }] });
await p.waitForTimeout(700);
const held = await ring('#topo');
check('toque: a lupa aparece enquanto o dedo está na tela', held > 100, String(held));
await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
await p.waitForTimeout(4500);
const released = await ring('#topo');
check('solto: a lupa some e não retoma o passeio', released < 20, String(released));

// segunda cena: demonstração na primeira entrada, não na volta
await p.evaluate(() => window.scrollTo(0, document.getElementById('contato').getBoundingClientRect().top + window.scrollY));
await p.waitForTimeout(3500);
const c1 = await ring('#contato');
check('Connection: demonstração na primeira entrada', c1 > 100, String(c1));
await p.screenshot({ path: `${out}/390-contato-demo.png` });
await p.waitForTimeout(8000);
check('Connection: some depois dos 7 s', (await ring('#contato')) < 20);
await p.evaluate(() => window.scrollTo(0, 0));
await p.waitForTimeout(1500);
await p.evaluate(() => window.scrollTo(0, document.getElementById('contato').getBoundingClientRect().top + window.scrollY));
await p.waitForTimeout(3500);
check('Connection: na volta não repete a demonstração', (await ring('#contato')) < 20);
check('console sem erros', logs.length === 0, logs.slice(0, 3).join(' | '));
await b.close();
