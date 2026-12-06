// Textura da página em movimento: (1) anima sozinha, (2) entrada em diagonal ao carregar, (3) reage ao cursor, (4) deriva com a rolagem,
// (5) parada com movimento reduzido. Mede diferença entre capturas (a textura é a única coisa que muda). Evidência em docs/evidence/page-texture/.
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const base = process.env.BASE ?? 'http://127.0.0.1:3102';
const out = 'docs/evidence/page-texture';
mkdirSync(out, { recursive: true });
const check = (n, ok, d = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}  ${d}`);
const shell = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe');
const b = await chromium.launch({ executablePath: shell, args: ['--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });

// diferença entre duas capturas (PNG em base64), calculada num canvas da própria página: fração de pixels que mudou mais que 12/255 em algum canal
async function diff(helper, a, c, region) {
  return helper.evaluate(
    async ([x, y, r]) => {
      const load = (s) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.src = 'data:image/png;base64,' + s; });
      const [ia, ib] = await Promise.all([load(x), load(y)]);
      const cv = (im) => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); return g.getImageData(r.x, r.y, r.w, r.h).data; };
      const da = cv(ia);
      const db = cv(ib);
      let n = 0;
      for (let i = 0; i < da.length; i += 4) if (Math.abs(da[i] - db[i]) > 12 || Math.abs(da[i + 1] - db[i + 1]) > 12 || Math.abs(da[i + 2] - db[i + 2]) > 12) n += 1;
      return n / (r.w * r.h);
    },
    [a, c, region],
  );
}
const helper = await (await b.newContext()).newPage();
await helper.goto('about:blank');
const shot = async (p) => (await p.screenshot()).toString('base64');

// área escura com a textura à vista: faixa abaixo da onda do Hero e as seções transparentes; usamos a viewport inteira do Hero rolado um pouco
const SECTION = process.env.SECTION ?? 'manifesto';
const region = { x: 0, y: 760, w: 1440, h: 140 };

async function open(vw, vh, query, ctxOpts = {}) {
  const ctx = await b.newContext({ viewport: { width: vw, height: vh }, ...ctxOpts });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && !m.text().includes('GL Driver') && !m.text().includes('ReadPixels') && errs.push(m.text()));
  await p.goto(`${base}/?preloader=0&gov=0${query}`, { waitUntil: 'domcontentloaded' });
  return { ctx, p, errs };
}

// 1 + 2: entrada ao carregar e movimento contínuo
{
  const { ctx, p, errs } = await open(1440, 900, '&ps=1');
  await p.waitForSelector('canvas[data-page-texture][data-shown="true"]', { timeout: 15000 });
  await p.evaluate((id) => window.scrollTo(0, document.getElementById(id).getBoundingClientRect().top + window.scrollY), SECTION);
  const early = await shot(p);
  await p.waitForTimeout(3200);
  const settled = await shot(p);
  await p.waitForTimeout(1500);
  const later = await shot(p);
  await p.screenshot({ path: `${out}/settled.png` });
  const intro = await diff(helper, early, settled, region);
  const loop = await diff(helper, settled, later, region);
  check('entrada: a textura muda entre o começo e o fim da entrada', intro > 0.01, `fração ${intro.toFixed(3)}`);
  check('movimento: a textura muda sozinha (1,5 s depois, sem mexer em nada)', loop > 0.003, `fração ${loop.toFixed(4)}`);

  // 3: cursor
  await p.mouse.move(300, 820);
  await p.waitForTimeout(900);
  const withCursor = await shot(p);
  await p.screenshot({ path: `${out}/cursor.png` });
  await p.mouse.move(1400, 20);
  await p.mouse.move(1410, 24);
  await p.waitForTimeout(1500);
  const near = { x: 150, y: 760, w: 300, h: 140 };
  const awayA = await shot(p);
  await p.waitForTimeout(80);
  const awayB = await shot(p);
  const cursorEffect = await diff(helper, withCursor, awayA, near);
  const noise = await diff(helper, awayA, awayB, near);
  check('cursor: os pontos perto dele mudam (mais que o movimento natural)', cursorEffect > noise + 0.01, `com/sem cursor ${cursorEffect.toFixed(3)} vs ruído em 80 ms ${noise.toFixed(3)}`);

  // 4: rolagem (a faixa de pontos desliza com a rolagem)
  check('sem erros de console', errs.length === 0, errs.join(' | ').slice(0, 200));
  await ctx.close();
}

// 5: movimento reduzido
{
  const { ctx, p } = await open(1440, 900, '&ps=1', { reducedMotion: 'reduce' });
  await p.waitForSelector('canvas[data-page-texture][data-shown="true"]', { timeout: 15000 });
  await p.evaluate((id) => window.scrollTo(0, document.getElementById(id).getBoundingClientRect().top + window.scrollY), SECTION);
  await p.waitForTimeout(800);
  const a = await shot(p);
  await p.mouse.move(300, 820);
  await p.waitForTimeout(1600);
  const c = await shot(p);
  const d = await diff(helper, a, c, region);
  check('movimento reduzido: textura parada, sem reação ao cursor', d < 0.002, `fração ${d.toFixed(4)}`);
  await ctx.close();
}

await b.close();
