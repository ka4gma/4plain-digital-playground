// QA: na Connection a lente some ao passar o mouse ou apertar nos botões e links de contato; no Hero o cabeçalho é preto com texto lime. Só leitura.
import { chromium } from '@playwright/test';
import path from 'node:path';
import os from 'node:os';
import { mkdirSync } from 'node:fs';

const base = process.env.BASE ?? 'http://127.0.0.1:3102';
const out = 'docs/evidence/lens-hide';
mkdirSync(out, { recursive: true });
const shell = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe');
const b = await chromium.launch({ executablePath: shell, args: ['--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const logs = [];
const check = (n, ok, d = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}  ${d}`);
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
const p = await ctx.newPage();
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !m.text().includes('GL Driver') && !m.text().includes('ReadPixels') && logs.push(m.text().slice(0, 160)));
p.on('pageerror', (e) => logs.push(String(e)));
const ring = () => p.evaluate(() => { const r = document.querySelector('#contato [data-lens-overlay] > div'); return r && !r.hidden ? Math.round(r.getBoundingClientRect().width) : 0; });
const center = (sel) => p.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);

await p.goto(`${base}/?preloader=0&gov=0`, { waitUntil: 'networkidle' });
await p.waitForFunction(() => !!document.documentElement.dataset.lensReady);

// cabeçalho do Hero
const hdr = await p.evaluate(() => {
  const h = document.querySelector('#topo [data-hwave="bar"]');
  const a = document.querySelector('#topo [data-lens-layer="plain"] nav a');
  return { bg: getComputedStyle(h).backgroundColor, link: getComputedStyle(a).color, h: Math.round(h.getBoundingClientRect().height) };
});
check('Hero: cabeçalho preto com links lime', hdr.bg === 'rgb(5, 5, 5)' && hdr.link === 'rgb(203, 211, 47)', JSON.stringify(hdr));
await p.screenshot({ path: `${out}/1440-hero-cabecalho.png`, clip: { x: 0, y: 0, width: 1440, height: 200 } });

await p.evaluate(() => window.scrollTo(0, document.getElementById('contato').getBoundingClientRect().top + window.scrollY));
await p.waitForTimeout(800);
const lead = await p.evaluate(() => { const r = document.querySelector('#contato [class*="lead"]').getBoundingClientRect(); return { x: r.left + 120, y: r.top + 10 }; });
await p.mouse.move(lead.x - 60, lead.y);
await p.mouse.move(lead.x, lead.y, { steps: 8 });
await p.waitForTimeout(900);
check('Connection: fora dos botões a lente aparece', (await ring()) > 100, String(await ring()));
await p.screenshot({ path: `${out}/1440-lente-fora.png` });

const hideCheck = async (sel, nome) => {
  const c = await center(sel);
  await p.mouse.move(c.x - 30, c.y - 10);
  await p.mouse.move(c.x, c.y, { steps: 6 });
  await p.waitForTimeout(900);
  const hover = await ring();
  await p.mouse.down();
  await p.waitForTimeout(600);
  const pressed = await ring();
  await p.screenshot({ path: `${out}/1440-${nome.replace(/[^a-z]/gi, '')}.png` });
  await p.mouse.up();
  check(`Connection: lente some ao passar e ao apertar em "${nome}"`, hover < 20 && pressed < 20, `hover=${hover} pressed=${pressed}`);
};
await hideCheck('#contato [data-cta]', 'botão do WhatsApp');
await hideCheck('#contato li[data-lens-hide] a', 'ícone do Instagram/WhatsApp');
await p.mouse.move(lead.x, lead.y, { steps: 10 });
await p.waitForTimeout(900);
check('Connection: saindo do botão a lente volta', (await ring()) > 100, String(await ring()));
await hideCheck('#contato a[href="#topo"]', 'Voltar ao topo'); // clica: por último, porque rola para o topo
check('console sem erros', logs.length === 0, logs.slice(0, 3).join(' | '));
await b.close();
