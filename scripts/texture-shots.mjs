// QA do pedido de textura: textura do Hero na página toda (exceto a Connection), lente menor e encolhendo sobre as linhas de Works,
// fundo da lente aberta com textura no lugar de verde e linhas. Só leitura.
import { chromium } from '@playwright/test';
import path from 'node:path';
import os from 'node:os';
import { mkdirSync } from 'node:fs';

const base = process.env.BASE ?? 'http://127.0.0.1:3102';
const out = 'docs/evidence/texture';
mkdirSync(out, { recursive: true });
const shell = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe');
const b = await chromium.launch({ executablePath: shell, args: ['--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const logs = [];
const check = (n, ok, d = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}  ${d}`);
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
const p = await ctx.newPage();
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !m.text().includes('GL Driver') && !m.text().includes('ReadPixels') && logs.push(m.text().slice(0, 160)));
p.on('pageerror', (e) => logs.push(String(e)));
await p.goto(`${base}/?preloader=0&gov=0`, { waitUntil: 'networkidle' });
await p.waitForFunction(() => !!document.documentElement.dataset.lensReady);
await p.waitForTimeout(600);
const tex = () => p.evaluate(() => { const c = document.querySelector('canvas[data-page-texture]'); return { o: Number(c.style.opacity), shown: c.dataset.shown, frozen: c.dataset.frozen ?? null }; });
const lensD = (scene) => p.evaluate((s) => { const r = document.querySelector(`[data-reveal-scope="${s}"] [data-lens-overlay] > div`); return r && !r.hidden ? Math.round(r.getBoundingClientRect().width) : null; }, scene);
const go = async (id, extra = 0) => { await p.evaluate(([i, e]) => window.scrollTo(0, document.getElementById(i).getBoundingClientRect().top + window.scrollY + e), [id, extra]); await p.waitForTimeout(700); };

// 1. textura da página: some no Hero (o Hero tem a própria) e cobre o resto
check('topo: textura da página já ligada (aparece sob a onda do Hero)', (await tex()).o > 0.95, JSON.stringify(await tex()));
for (const [id, extra, tag] of [['manifesto', 0, 'manifesto'], ['trabalhos', 0, 'works'], ['processo', 1800, 'process'], ['capacidades', 0, 'capacidades']]) {
  await go(id, extra);
  const t = await tex();
  await p.screenshot({ path: `${out}/1440-${tag}.png` });
  check(`${tag}: textura da página visível`, t.o > 0.95 && t.shown === 'true', JSON.stringify(t));
}
await go('contato', -450);
await p.screenshot({ path: `${out}/1440-onda.png` });
await go('contato', 0);
const covered = await p.evaluate(() => { const el = document.elementFromPoint(720, 450); return el?.closest('#contato') !== null; });
check('Connection: nenhum ponto da textura sobre a página lime', covered);
await p.screenshot({ path: `${out}/1440-connection.png` });

// 2. lente menor
await p.evaluate(() => window.scrollTo(0, 0));
await p.waitForTimeout(500);
await p.mouse.move(300, 300);
await p.mouse.move(700, 450, { steps: 10 });
await p.waitForTimeout(800);
const heroD = await lensD('entrance');
check('Hero: lente de ~210 px sobre a palavra (era 280)', heroD !== null && Math.abs(heroD - 210) <= 8, String(heroD));
await p.mouse.move(1000, 700, { steps: 10 });
await p.waitForTimeout(900);
const heroRest = await lensD('entrance');
check('Hero: lente de ~170 px em repouso (era 220)', heroRest !== null && Math.abs(heroRest - 170) <= 8, String(heroRest));
await p.mouse.move(700, 450, { steps: 8 });
await p.waitForTimeout(700);

// 3. lente aberta: fundo com textura, sem linhas
await p.mouse.down();
await p.waitForTimeout(1500);
await p.screenshot({ path: `${out}/1440-lente-aberta.png` });
const bg = await p.evaluate(() => { const l = document.querySelector('#topo [data-lens-layer="revealed"]'); const before = getComputedStyle(l, '::before'); return { img: before.backgroundImage.slice(0, 22), hair: getComputedStyle(l).getPropertyValue('--ps-hairline').trim(), anim: before.animationName }; });
check('lente aberta: fundo com malha de pontos e sem linhas de grade', bg.img.startsWith('radial-gradient') && bg.hair === 'transparent' && bg.anim.endsWith('texture-drift'), JSON.stringify(bg));
await p.mouse.up();

check('console sem erros', logs.length === 0, logs.slice(0, 3).join(' | '));
await ctx.close();
await b.close();
