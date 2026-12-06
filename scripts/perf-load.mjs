// Carregamento: requisições (tipo, bytes, início/fim), FCP/LCP e tempo até o preloader sair, com ou sem estrangulamento de rede/CPU.
// Uso: BASE=http://127.0.0.1:3102 [NET=4g|3g|none] [CPU=1|4] node scripts/perf-load.mjs
import { chromium } from '@playwright/test';
import path from 'node:path';
import os from 'node:os';

const base = process.env.BASE ?? 'http://127.0.0.1:3102';
const net = process.env.NET ?? 'none';
const cpu = Number(process.env.CPU ?? 1);
const NETS = {
  '4g': { latency: 60, downloadThroughput: (9 * 1024 * 1024) / 8, uploadThroughput: (4 * 1024 * 1024) / 8 },
  '3g': { latency: 300, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 },
};
const shell = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe');
const b = await chromium.launch({ executablePath: shell, args: ['--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });

for (const [vw, vh, tag, opts] of [[1440, 900, 'desktop', {}], [390, 844, 'mobile', { hasTouch: true, isMobile: true, deviceScaleFactor: 2 }]]) {
  const ctx = await b.newContext({ viewport: { width: vw, height: vh }, ...opts });
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  if (NETS[net]) await cdp.send('Network.emulateNetworkConditions', { offline: false, ...NETS[net] });
  if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  await p.addInitScript(() => {
    window.__m = { fcp: 0, lcp: 0, done: 0, exit: 0 };
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') window.__m.fcp = e.startTime; }).observe({ type: 'paint', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    const iv = setInterval(() => {
      const h = document.documentElement;
      if (!window.__m.exit && document.querySelector('[data-pl-root][data-phase="exit"]')) window.__m.exit = performance.now();
      if (h.dataset.preloader === 'done') { window.__m.done = performance.now(); clearInterval(iv); }
    }, 16);
  });
  const reqs = [];
  p.on('response', async (r) => {
    const t = r.request().timing();
    reqs.push({ url: r.url().replace(base, ''), type: r.request().resourceType(), status: r.status(), len: Number(r.headers()['content-length'] ?? 0), enc: r.headers()['content-encoding'] ?? '', start: Math.round(t.startTime ? 0 : 0) });
  });
  const t0 = Date.now();
  await p.goto(`${base}/`, { waitUntil: 'load' });
  await p.waitForFunction(() => document.documentElement.dataset.preloader === 'done', null, { timeout: 20000 }).catch(() => {});
  const m = await p.evaluate(() => ({ ...window.__m, nav: Math.round(performance.getEntriesByType('navigation')[0].loadEventEnd) }));
  const res = await p.evaluate(() => performance.getEntriesByType('resource').map((e) => ({ n: e.name.replace(location.origin, ''), t: e.initiatorType, s: Math.round(e.startTime), d: Math.round(e.responseEnd), kb: Math.round(e.transferSize / 102.4) / 10 })));
  console.log(`\n== ${tag} net=${net} cpu=${cpu}x  FCP ${Math.round(m.fcp)} ms  LCP ${Math.round(m.lcp)} ms  load ${m.nav} ms  preloader saída-inicia ${Math.round(m.exit)} ms  site-visível ${Math.round(m.done)} ms  (parede ${Date.now() - t0} ms)`);
  const sum = { js: 0, css: 0, img: 0, font: 0, other: 0 };
  for (const r of res) {
    const k = /\.js/.test(r.n) ? 'js' : /\.css/.test(r.n) ? 'css' : /\.(webp|png|jpe?g|svg|avif)/.test(r.n) ? 'img' : /\.woff2?/.test(r.n) ? 'font' : 'other';
    sum[k] += r.kb;
  }
  console.log('KB transferidos:', JSON.stringify(sum), `requisições ${res.length}`);
  if (process.env.LIST) for (const r of res.sort((a, c) => a.s - c.s)) console.log(`  ${String(r.s).padStart(5)}→${String(r.d).padStart(5)}  ${String(r.kb).padStart(6)} KB  ${r.t.padEnd(8)} ${r.n}`);
  await ctx.close();
}
await b.close();
