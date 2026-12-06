// Rodapé com link "Privacidade" e a página /privacidade, em 1440 e 390. Evidência em docs/evidence/privacy/.
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const base = process.env.BASE ?? 'http://127.0.0.1:3102';
const out = 'docs/evidence/privacy';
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
  await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await p.waitForTimeout(1800);
  const link = p.locator('a[href="/privacidade"]');
  check(`${tag}: link Privacidade no rodapé`, (await link.count()) === 1);
  const box = await link.boundingBox();
  const vp = p.viewportSize();
  check(`${tag}: link dentro da tela`, !!box && box.x >= 0 && box.x + box.width <= vp.width && box.y + box.height <= vp.height + 1, JSON.stringify(box));
  await p.screenshot({ path: `${out}/${tag}-footer.png` });
  await link.click();
  await p.waitForURL('**/privacidade');
  await p.waitForTimeout(600);
  check(`${tag}: página abre com h1`, (await p.locator('h1').textContent()) === 'Política de Privacidade');
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  check(`${tag}: sem rolagem horizontal`, !overflow);
  await p.screenshot({ path: `${out}/${tag}-page.png`, fullPage: true });
  check(`${tag}: sem erros de console`, errs.length === 0, errs.join(' | ').slice(0, 200));
  await ctx.close();
}
await b.close();
