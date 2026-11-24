// Medição de desempenho da lente (M1.6). Uso: node scripts/perf.mjs <baseUrl> [saidaJson] [cenarios...]
// ATENÇÃO: headless shell usa raster por software; os números são pessimistas e servem para comparar cenários.
import { chromium } from '@playwright/test';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const base = process.argv[2] ?? 'http://127.0.0.1:3102';
const outJson = process.argv[3] ?? 'docs/evidence/m1/perf-report.json';
const only = process.argv.slice(4);
mkdirSync(path.dirname(outJson), { recursive: true });
const shell = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe');
const browser = await chromium.launch({ ...(existsSync(shell) ? { executablePath: shell } : {}), args: ['--enable-precise-memory-info'] });

const DURATION = 4000;

const scenarios = [
  { name: 'base (mag on, gov off)', q: '?debug&gov=0', mode: 'move' },
  { name: 'sem ampliação (mag=0)', q: '?debug&gov=0&mag=0', mode: 'move' },
  { name: 'hover na palavra Ø400', q: '?debug&gov=0', mode: 'hover' },
  { name: 'aberta Ø1800', q: '?debug&gov=0', mode: 'open' },
  { name: 'aberta Ø1800 sem ampliação', q: '?debug&gov=0&mag=0', mode: 'open' },
  { name: '3 camadas', q: '?debug&gov=0&layers=3', mode: 'move' },
  { name: '4 camadas', q: '?debug&gov=0&layers=4', mode: 'move' },
  { name: 'CPU 4× base', q: '?debug&gov=0', mode: 'move', cpu: 4 },
  { name: 'CPU 4× aberta', q: '?debug&gov=0', mode: 'open', cpu: 4 },
  { name: 'CPU 4× aberta + governador', q: '?debug', mode: 'open', cpu: 4 },
  { name: 'CPU 6× aberta + governador', q: '?debug', mode: 'open', cpu: 6 },
  { name: 'mobile 390 aberta (CPU 4×)', q: '?debug&gov=0', mode: 'touch', cpu: 4, vp: [390, 844] },
];

const out = [];
for (const sc of scenarios) {
  if (only.length && !only.some((o) => sc.name.includes(o))) continue;
  const vp = sc.vp ?? [1440, 900];
  const ctx = await browser.newContext({ viewport: { width: vp[0], height: vp[1] }, hasTouch: sc.mode === 'touch', deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto(base + '/' + sc.q, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => !!document.documentElement.dataset.lensReady);
  await page.evaluate(() => document.fonts.ready);
  const cdp = await ctx.newCDPSession(page);
  if (sc.cpu) await cdp.send('Emulation.setCPUThrottlingRate', { rate: sc.cpu });
  await page.evaluate(() => {
    window.__long = 0;
    new PerformanceObserver((l) => { window.__long += l.getEntries().length; }).observe({ entryTypes: ['longtask'] });
  });
  const mem0 = await page.evaluate(() => performance.memory?.usedJSHeapSize ?? 0);
  const [W, H] = vp;
  const cx = W / 2;
  const cy = H / 2;

  if (sc.mode === 'touch') {
    const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    await touch('touchStart', cx, cy + 100);
    await page.waitForTimeout(700);
    await page.evaluate(() => window.__lens.resetStats());
    const t0 = Date.now();
    let i = 0;
    while (Date.now() - t0 < DURATION) {
      i += 1;
      await touch('touchMove', cx + Math.sin(i / 20) * 140, cy + 100 + Math.cos(i / 17) * 6);
      await page.waitForTimeout(8);
    }
  } else {
    await page.mouse.move(cx, cy);
    if (sc.mode === 'hover') await page.mouse.move(W - 64 - 245, 260, { steps: 6 });
    if (sc.mode === 'open') await page.mouse.down();
    await page.waitForTimeout(sc.mode === 'open' ? 1500 : 700);
    await page.evaluate(() => window.__lens.resetStats());
    const t0 = Date.now();
    let i = 0;
    while (Date.now() - t0 < DURATION) {
      i += 1;
      const x = sc.mode === 'hover' ? W - 64 - 245 + Math.sin(i / 25) * 40 : cx + Math.sin(i / 30) * (W * 0.38);
      const y = sc.mode === 'hover' ? 260 + Math.cos(i / 20) * 30 : cy + Math.cos(i / 23) * (H * 0.3);
      await page.mouse.move(x, y);
      await page.waitForTimeout(8);
    }
    if (sc.mode === 'open') await page.mouse.up();
  }

  const r = await page.evaluate(() => ({ stats: window.__lens.stats(), state: window.__lens.state(), long: window.__long, mem: performance.memory?.usedJSHeapSize ?? 0 }));
  const row = {
    cenario: sc.name,
    frames: r.stats.frames,
    fpsMedio: Math.round(1000 / (r.stats.frameMsAvg || 1)),
    quadroMs_med: +r.stats.frameMsAvg.toFixed(1),
    quadroMs_p95: +r.stats.frameMsP95.toFixed(1),
    quadroMs_max: +r.stats.frameMsMax.toFixed(1),
    tickMs_med: +r.stats.tickMsAvg.toFixed(2),
    tickMs_p95: +r.stats.tickMsP95.toFixed(2),
    tickMs_max: +r.stats.tickMsMax.toFixed(2),
    raioFinal: Math.round(r.state.r),
    degrau: r.stats.tier,
    camadas: r.stats.layers,
    tarefasLongas: r.long,
    heapMB: +(r.mem / 1048576).toFixed(1),
    heapDeltaMB: +((r.mem - mem0) / 1048576).toFixed(1),
  };
  out.push(row);
  console.log(JSON.stringify(row));
  if (sc.cpu) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await ctx.close();
}
await browser.close();
writeFileSync(outJson, JSON.stringify({ base, date: new Date().toISOString(), nota: 'headless shell, raster por software; comparar cenários entre si', rows: out }, null, 2));
