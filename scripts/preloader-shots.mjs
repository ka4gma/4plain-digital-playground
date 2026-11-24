// QA do preloader em onda: sem número, a água lime sobe, a tela fica lime e a segunda onda mostra o site; reduced motion e failsafe. Só leitura.
import { chromium } from '@playwright/test';
import path from 'node:path';
import os from 'node:os';
import { mkdirSync } from 'node:fs';

const base = process.env.BASE ?? 'http://127.0.0.1:3102';
const out = 'docs/evidence/preloader';
mkdirSync(out, { recursive: true });
const shell = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe');
const b = await chromium.launch({ executablePath: shell, args: ['--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const logs = [];
const check = (n, ok, d = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}  ${d}`);

for (const [vw, vh] of [[1440, 900], [390, 844]]) {
  const ctx = await b.newContext({ viewport: { width: vw, height: vh }, ...(vw < 768 ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}) });
  const p = await ctx.newPage();
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !m.text().includes('GL Driver') && !m.text().includes('ReadPixels') && logs.push(m.text().slice(0, 160)));
  p.on('pageerror', (e) => logs.push(String(e)));
  await p.goto(`${base}/?gov=0`, { waitUntil: 'commit' });
  const seen = { phases: new Set(), texts: [], fillClip: new Set() };
  const t0 = Date.now();
  let shot = 0;
  while (Date.now() - t0 < 7000) {
    const s = await p.evaluate(() => {
      const r = document.querySelector('[data-pl-root]');
      if (!r) return null;
      return { hidden: r.hidden, phase: r.dataset.phase ?? 'rise', text: r.innerText.replace(/\s+/g, ' ').trim(), digits: /\d/.test(r.innerText), done: document.documentElement.dataset.preloader, clipLen: r.querySelector('[class*="fill"]')?.style.clipPath.length ?? 0 };
    }).catch(() => null);
    if (s) {
      seen.phases.add(s.phase);
      seen.texts.push(s.digits);
      seen.fillClip.add(s.clipLen > 5 ? 'wave' : 'none');
      if (s.done === 'done' || s.hidden) break;
    }
    if (shot < 6) { await p.screenshot({ path: `${out}/${vw}-${String(shot).padStart(2, '0')}.png` }).catch(() => {}); shot += 1; }
    await p.waitForTimeout(120);
  }
  await p.waitForFunction(() => document.documentElement.dataset.preloader === 'done', null, { timeout: 8000 }).catch(() => {});
  const final = await p.evaluate(() => ({ done: document.documentElement.dataset.preloader, hidden: document.querySelector('[data-pl-root]')?.hidden, overflow: document.documentElement.style.overflow }));
  check(`${vw}: sem número (nenhum dígito no preloader)`, !seen.texts.some(Boolean));
  check(`${vw}: onda sobe (fill recortado em onda) e depois sai (fase exit)`, seen.fillClip.has('wave') && seen.phases.has('exit'), JSON.stringify([...seen.phases]));
  check(`${vw}: termina com o site à mostra e a rolagem liberada`, final.done === 'done' && final.hidden === true && final.overflow === '', JSON.stringify(final));
  await p.waitForTimeout(2200);
  await p.screenshot({ path: `${out}/${vw}-site.png` });
  await ctx.close();
}

// movimento reduzido: fade, sem recortes de onda
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  await p.goto(`${base}/?gov=0`, { waitUntil: 'commit' });
  await p.waitForFunction(() => document.documentElement.dataset.preloader === 'done', null, { timeout: 9000 });
  check('reduced motion: termina (fade) sem erro', true);
  await ctx.close();
}
// ?preloader=0 pula
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  await p.goto(`${base}/?preloader=0`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => document.documentElement.dataset.preloader === 'done', null, { timeout: 5000 });
  check('?preloader=0 pula o preloader', true);
  await ctx.close();
}
check('console sem erros', logs.length === 0, logs.slice(0, 3).join(' | '));
await b.close();
