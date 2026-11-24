// QA das páginas reais em loop nas obras (Works): imagem carregada, animação de transform rodando, capturas nos trechos do loop. Só leitura.
import { chromium } from '@playwright/test';
import path from 'node:path';
import os from 'node:os';
import { mkdirSync } from 'node:fs';

const base = process.env.BASE ?? 'http://127.0.0.1:3102';
const out = 'docs/evidence/works-loop';
mkdirSync(out, { recursive: true });
const shell = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell.exe'.replace('chrome-headless-shell.exe', 'chrome-headless-shell-win64/chrome-headless-shell.exe'));
const b = await chromium.launch({ executablePath: shell, args: ['--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const logs = [];
const check = (n, ok, d = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}  ${d}`);
const slugs = ['metodo-eixo', 'bicho-de-casa', 'personal-trainer', 'bio-4plain'];
// instantes (ms) do loop onde a câmera está parada em cada trecho
const stops = { 'metodo-eixo': [1000, 6000, 11000], 'bicho-de-casa': [1000, 5500, 10500], 'personal-trainer': [1000, 5500, 10500], 'bio-4plain': [500, 7000] };

for (const [vw, vh] of [[1440, 900], [390, 844]]) {
  const ctx = await b.newContext({ viewport: { width: vw, height: vh }, ...(vw < 768 ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}) });
  const p = await ctx.newPage();
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !m.text().includes('GL Driver') && !m.text().includes('ReadPixels') && logs.push(m.text().slice(0, 160)));
  p.on('pageerror', (e) => logs.push(String(e)));
  p.on('response', (r) => r.status() >= 400 && logs.push(`${r.status()} ${r.url().slice(0, 80)}`));
  await p.goto(`${base}/?preloader=0&gov=0`, { waitUntil: 'networkidle' });
  await p.waitForFunction(() => !!document.documentElement.dataset.lensReady);
  for (const slug of slugs) {
    await p.evaluate(() => window.scrollTo(0, document.getElementById('trabalhos').getBoundingClientRect().top + window.scrollY));
    await p.waitForTimeout(500);
    await p.evaluate((s) => document.querySelector(`a[href="#obra-${s}"]`).click(), slug);
    await p.waitForTimeout(1800);
    const st = await p.evaluate((s) => {
      const d = document.querySelector(`[data-lens-layer="plain"] [data-slug="${s}"][data-mode="plain"], [data-lens-layer="plain"] section[data-slug="${s}"]`);
      const imgs = [...document.querySelectorAll(`[data-lens-layer="plain"] [data-slug="${s}"] img`)].filter((i) => i.getBoundingClientRect().width > 0);
      return imgs.map((i) => ({ kind: i.dataset.kind, ok: i.complete && i.naturalWidth > 0, anims: i.getAnimations().length, running: i.getAnimations().every((a) => a.playState === 'running'), w: Math.round(i.getBoundingClientRect().width), alt: i.alt.slice(0, 24), filter: getComputedStyle(i.closest('[data-mode]')).filter.slice(0, 18) }));
    }, slug);
    check(`${vw} ${slug}: imagem real carregada e loop rodando`, st.length >= 1 && st.every((x) => x.ok && x.anims === 1 && x.running && x.alt), JSON.stringify(st));
    for (const t of stops[slug]) {
      await p.evaluate(([s, ms]) => { for (const i of document.querySelectorAll(`[data-slug="${s}"] img`)) for (const a of i.getAnimations()) { a.pause(); a.currentTime = ms; } }, [slug, t]);
      await p.waitForTimeout(250);
      await p.screenshot({ path: `${out}/${vw}-${slug}-${t}.png` });
    }
    await p.keyboard.press('Escape');
    await p.waitForTimeout(1200);
  }
  await ctx.close();
}
check('console/rede sem erros', logs.length === 0, logs.slice(0, 3).join(' | '));
await b.close();
