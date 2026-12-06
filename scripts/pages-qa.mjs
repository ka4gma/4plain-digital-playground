// QA do build estático sob prefixo (simulação do GitHub Pages): nenhuma requisição falha, imagens carregam, fontes carregam,
// /privacidade abre, ícone e manifesto respondem, sem erros de console, contato presente. Evidência em docs/evidence/pages/.
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const origin = process.env.ORIGIN ?? 'http://127.0.0.1:3103';
const base = process.env.BASE_PATH ?? '/4plain-digital-playground';
const out = 'docs/evidence/pages';
mkdirSync(out, { recursive: true });
const check = (n, ok, d = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}  ${d}`);
const shell = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe');
const b = await chromium.launch({ executablePath: shell, args: ['--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });

for (const [vw, vh, tag, opts] of [[1440, 900, '1440', {}], [390, 844, '390', { hasTouch: true, isMobile: true, deviceScaleFactor: 2 }]]) {
  const ctx = await b.newContext({ viewport: { width: vw, height: vh }, ...opts });
  const p = await ctx.newPage();
  const bad = [];
  const errs = [];
  p.on('response', (r) => r.status() >= 400 && bad.push(`${r.status()} ${r.url().replace(origin, '')}`));
  p.on('requestfailed', (r) => r.failure()?.errorText !== 'net::ERR_ABORTED' && bad.push(`FAIL ${r.url().replace(origin, '')}`));
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && !m.text().includes('GL Driver') && !m.text().includes('ReadPixels') && errs.push(m.text()));
  await p.goto(`${origin}${base}/?preloader=0&gov=0`, { waitUntil: 'networkidle' });
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `${out}/${tag}-home.png` });
  check(`${tag}: home abre com o título da marca`, (await p.title()).includes('4PLAIN'), await p.title());
  check(`${tag}: frase do Hero presente`, (await p.locator('[data-hero-desc]').first().textContent()) === 'Não criamos artes, resolvemos problemas');
  const meta = await p.evaluate(() => ({
    canonical: document.querySelector('link[rel=canonical]')?.getAttribute('href'),
    icon: document.querySelector('link[rel=icon]')?.getAttribute('href'),
    og: document.querySelector('meta[property="og:image"]')?.getAttribute('content'),
  }));
  check(`${tag}: canonical, ícone e og:image levam o prefixo`, [meta.canonical, meta.icon, meta.og].every((u) => u?.includes(base)), JSON.stringify(meta));

  // rola até Trabalhos para carregar as imagens (lazy) e confere que decodificaram
  await p.evaluate(() => document.getElementById('trabalhos')?.scrollIntoView());
  await p.waitForTimeout(2500);
  // camadas inativas ficam visibility:hidden (lazy não carrega); então confere cada src distinto por requisição direta
  const srcs = await p.evaluate(() => [...new Set([...document.querySelectorAll('#trabalhos img')].map((i) => i.getAttribute('src')))]);
  const resp = await Promise.all(srcs.map((s) => p.request.get(`${origin}${s}`)));
  check(`${tag}: imagens de Trabalhos usam o prefixo e respondem webp`, srcs.length >= 4 && srcs.every((s) => s.startsWith(base)) && resp.every((r) => r.ok() && r.headers()['content-type'] === 'image/webp'), `${srcs.length} srcs`);
  const vis = await p.evaluate(() => [...document.querySelectorAll('#trabalhos img')].filter((i) => { for (let e = i; e; e = e.parentElement) if (getComputedStyle(e).visibility === 'hidden' || getComputedStyle(e).display === 'none') return false; return true; }).map((i) => i.complete && i.naturalWidth > 0));
  check(`${tag}: imagens visíveis decodificam`, vis.every(Boolean), `${vis.length} visíveis`);
  const fonts = await p.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family); });
  check(`${tag}: fontes carregadas`, fonts.length >= 2, [...new Set(fonts)].join(','));

  const contact = await p.evaluate(() => document.querySelectorAll('#contato a[href^="https://wa.me"], #contato button, #contato a[href*="instagram"]').length);
  check(`${tag}: contato presente`, contact > 0, String(contact));

  // privacidade pelo link do rodapé (Link do Next respeita o basePath)
  await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await p.waitForTimeout(1200);
  await p.locator('a[href$="/privacidade"]').first().click();
  await p.waitForURL(`**${base}/privacidade`);
  check(`${tag}: /privacidade abre pelo rodapé`, (await p.locator('h1').textContent()) === 'Política de Privacidade', p.url());
  await p.screenshot({ path: `${out}/${tag}-privacidade.png`, fullPage: true });

  const man = await p.request.get(`${origin}${base}/manifest.webmanifest`);
  const icon = await p.request.get(`${origin}${base}/icon.png`);
  const ogimg = await p.request.get(`${origin}${base}/og.png`);
  check(`${tag}: manifesto, ícone e og.png respondem (PNG)`, man.ok() && icon.ok() && ogimg.ok() && icon.headers()['content-type'] === 'image/png' && ogimg.headers()['content-type'] === 'image/png');
  const nf = await p.request.get(`${origin}${base}/nao-existe`);
  check(`${tag}: rota inexistente devolve 404 com a página 404`, nf.status() === 404);

  check(`${tag}: nenhuma requisição falhou`, bad.length === 0, bad.slice(0, 6).join(' | '));
  check(`${tag}: sem erros de console`, errs.length === 0, errs.join(' | ').slice(0, 240));
  await ctx.close();
}
await b.close();
