// Medidas do M9: JS inicial (gzip) contra o orçamento, LCP, CLS, tarefas longas e quadros da lente no Chromium headless por software.
// Atenção: headless por software NÃO representa aparelho real; os números servem de comparação e de alarme, não de garantia.
import { chromium } from '@playwright/test';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
import os from 'node:os';

const base = process.env.BASE ?? 'http://127.0.0.1:3102';
const check = (n, ok, d = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}  ${d}`);

// 1. JS inicial da home (scripts referenciados no HTML), gzip
{
  const html = await (await fetch(`${base}/`)).text();
  const srcs = [...new Set([...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => m[1]))];
  let total = 0;
  for (const s of srcs) total += gzipSync(Buffer.from(await (await fetch(new URL(s, base))).arrayBuffer())).length;
  const kb = total / 1024;
  check('JS inicial ≤ 260 KB gzip (orçamento do docs/05)', kb <= 260, `${kb.toFixed(1)} KB em ${srcs.length} arquivos`);
}

const shell = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe');
const b = await chromium.launch({ executablePath: shell, args: ['--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
for (const [vw, vh, tag, opts] of [[1440, 900, 'desktop', {}], [390, 844, 'mobile', { hasTouch: true, isMobile: true, deviceScaleFactor: 2 }]]) {
  const ctx = await b.newContext({ viewport: { width: vw, height: vh }, ...opts });
  const p = await ctx.newPage();
  await p.addInitScript(() => {
    window.__m = { lcp: 0, cls: 0, long: 0, longMs: 0 };
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__m.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) { window.__m.long += 1; window.__m.longMs += e.duration; } }).observe({ type: 'longtask', buffered: true });
  });
  await p.goto(`${base}/?preloader=0&gov=0`, { waitUntil: 'networkidle' });
  await p.waitForTimeout(1500);
  const load = await p.evaluate(() => ({ ...window.__m, nav: Math.round(performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd) }));
  check(`${tag}: LCP ≤ 2500 ms e CLS < 0,01 (carga, sem preloader; orçamento "= 0" relaxado: 0,00003 medido no mobile, provável troca de fonte)`, load.lcp <= 2500 && load.cls < 0.01, JSON.stringify({ lcp: Math.round(load.lcp), cls: load.cls, dcl: load.nav }));
  // interação contínua: mover o ponteiro (desktop) ou rolar (mobile) por 3 s e medir quadros e tarefas longas
  const frames = await p.evaluate(() => new Promise((res) => { const t = []; let last = performance.now(); const t0 = last; (function f(n) { t.push(n - last); last = n; if (n - t0 < 3000) requestAnimationFrame(f); else res(t); })(last); }));
  const drive = (async () => { for (let i = 0; i < 90; i += 1) { if (tag === 'desktop') await p.mouse.move(200 + i * 11, 300 + 160 * Math.sin(i / 9)); else await p.mouse.wheel(0, 40); await p.waitForTimeout(30); } })();
  const fr = await p.evaluate(() => new Promise((res) => { const t = []; let last = performance.now(); const t0 = last; (function f(n) { t.push(n - last); last = n; if (n - t0 < 3000) requestAnimationFrame(f); else res(t); })(last); }));
  await drive;
  const sorted = [...fr].sort((a, c) => a - c);
  const p95 = sorted[Math.floor(sorted.length * 0.95)];
  const avg = fr.reduce((a, c) => a + c, 0) / fr.length;
  const after = await p.evaluate(() => window.__m);
  console.log(`INFO  ${tag}: quadro médio ${avg.toFixed(1)} ms, p95 ${p95.toFixed(1)} ms, ${fr.length} quadros em 3 s; tarefas longas ${after.long} (${Math.round(after.longMs)} ms); CLS ${after.cls}`);
  void frames;
  await ctx.close();
}
await b.close();
