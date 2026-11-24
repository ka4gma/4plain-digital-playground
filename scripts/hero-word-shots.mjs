// QA do motion do 4PLAIN no Hero: entra como ondas subindo (depois do preloader) e some como ondas ao rolar. Só leitura.
import { chromium } from '@playwright/test';
import path from 'node:path';
import os from 'node:os';
import { mkdirSync } from 'node:fs';

const base = process.env.BASE ?? 'http://127.0.0.1:3102';
const out = 'docs/evidence/hero-word';
mkdirSync(out, { recursive: true });
const shell = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe');
const b = await chromium.launch({ executablePath: shell, args: ['--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const logs = [];
const check = (n, ok, d = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}  ${d}`);
const clip = (p) => p.evaluate(() => document.querySelector('#topo [data-lens-target="word"]')?.style.clipPath ?? 'none');

for (const [vw, vh] of [[1440, 900], [390, 844]]) {
  const ctx = await b.newContext({ viewport: { width: vw, height: vh }, ...(vw < 768 ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}) });
  const p = await ctx.newPage();
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !m.text().includes('GL Driver') && !m.text().includes('ReadPixels') && logs.push(m.text().slice(0, 160)));
  p.on('pageerror', (e) => logs.push(String(e)));

  // entrada: sem preloader a onda começa na hidratação
  await p.goto(`${base}/?preloader=0&gov=0`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => !!document.documentElement.dataset.lensReady, null, { timeout: 15000 });
  const seen = [];
  for (const t of [0, 250, 450, 450, 600, 900]) {
    await p.waitForTimeout(t);
    seen.push((await clip(p)).length);
    if (seen.length === 3) await p.screenshot({ path: `${out}/${vw}-entrada-meio.png` });
  }
  await p.waitForTimeout(1500);
  const final = await clip(p);
  check(`${vw}: entrada em onda (clip-path presente e muda) e termina com a palavra inteira`, final === '' && seen.some((n) => n > 50), `${seen.join(',')} final="${final}"`);
  await p.screenshot({ path: `${out}/${vw}-entrada-fim.png` });

  // saída ao rolar
  for (const [frac, tag] of [[0.3, 'saida-30'], [0.6, 'saida-60']]) {
    await p.evaluate((f) => window.scrollTo(0, Math.round(innerHeight * f)), frac);
    await p.waitForTimeout(700);
    const c = await clip(p);
    check(`${vw}: rolar ${frac * 100}% recorta a palavra em onda`, c.startsWith('polygon('), c.slice(0, 40));
    await p.screenshot({ path: `${out}/${vw}-${tag}.png` });
  }
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.waitForTimeout(700);
  check(`${vw}: de volta ao topo a palavra volta inteira`, (await clip(p)) === '');
  await ctx.close();
}

// movimento reduzido: sem recorte nenhum
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  await p.goto(`${base}/?preloader=0&gov=0`, { waitUntil: 'networkidle' });
  await p.waitForTimeout(800);
  check('reduced motion: palavra inteira, sem clip-path', (await clip(p)) === '');
  await p.evaluate(() => window.scrollTo(0, 300));
  await p.waitForTimeout(400);
  check('reduced motion: sem recorte ao rolar', (await clip(p)) === '');
  await ctx.close();
}

// com preloader: a palavra espera a íris
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  await p.goto(`${base}/?gov=0`, { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(500);
  const early = await clip(p);
  await p.waitForFunction(() => document.documentElement.dataset.preloader === 'done', null, { timeout: 20000 });
  await p.waitForTimeout(2200);
  const late = await clip(p);
  check('com preloader: escondida enquanto carrega e inteira depois', early.startsWith('polygon(') && late === '', `early=${early.slice(0, 12)} late="${late}"`);
  await ctx.close();
}
check('console sem erros', logs.length === 0, logs.slice(0, 3).join(' | '));
await b.close();
