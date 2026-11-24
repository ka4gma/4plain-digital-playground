// Capturas do Hero para comparação com o Figma. Uso: node scripts/capture.mjs <baseUrl> <pastaDeSaida> [casos...]
// Usa o headless shell já instalado (sem baixar navegador).
import { chromium } from '@playwright/test';
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const base = process.argv[2] ?? 'http://127.0.0.1:3100';
const out = process.argv[3] ?? 'docs/evidence/m1';
const only = process.argv.slice(4);
mkdirSync(out, { recursive: true });

const shell = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe');
const executablePath = existsSync(shell) ? shell : undefined;

const cases = {
  'desktop-plain': { vp: [1440, 900], dpr: 1, q: '?capture=plain' },
  'desktop-lens': { vp: [1440, 900], dpr: 1, q: '?capture=lens&lx=1100&ly=330&ld=480&phase=0' },
  'mobile-plain': { vp: [390, 844], dpr: 1, q: '?capture=plain', touch: true },
  'mobile-loupe': { vp: [390, 844], dpr: 1, q: '?capture=loupe&tx=270&ty=470', touch: true },
  'w768': { vp: [768, 1024], dpr: 1, q: '?capture=lens&lx=420&ly=520&ld=320', touch: true },
  'w1024': { vp: [1024, 768], dpr: 1, q: '?capture=lens&lx=700&ly=300&ld=320' },
};

const browser = await chromium.launch(executablePath ? { executablePath } : {});
for (const [name, c] of Object.entries(cases)) {
  if (only.length && !only.includes(name)) continue;
  const ctx = await browser.newContext({ viewport: { width: c.vp[0], height: c.vp[1] }, deviceScaleFactor: c.dpr, hasTouch: Boolean(c.touch), isMobile: false });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(base + '/' + c.q, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => !!document.documentElement.dataset.lensReady, null, { timeout: 15000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(out, `app-${name}.png`) });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  console.log(name, 'overflowX', overflow, 'errors', errors.length ? errors.slice(0, 2) : 0);
  await ctx.close();
}
await browser.close();
