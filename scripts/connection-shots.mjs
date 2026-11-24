// QA do M7 Connection. EXPECT=none (build sem variáveis de contato) ou EXPECT=full (build com valores FICTÍCIOS de teste). Só leitura.
import { chromium } from '@playwright/test';
import path from 'node:path';
import os from 'node:os';
import { mkdirSync } from 'node:fs';

const base = process.env.BASE ?? 'http://127.0.0.1:3102';
const expect = process.env.EXPECT ?? 'none';
const out = `docs/evidence/m7-connection/${expect}`;
mkdirSync(out, { recursive: true });
const shell = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe');
const b = await chromium.launch({ executablePath: shell, args: ['--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const logs = [];
const check = (n, ok, d = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}  ${d}`);

async function open(vw, vh, query = '', ctxOpts = {}) {
  const ctx = await b.newContext({ viewport: { width: vw, height: vh }, ...ctxOpts });
  const p = await ctx.newPage();
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !m.text().includes('GL Driver') && !m.text().includes('ReadPixels') && logs.push(`${vw}${query}: ${m.text().slice(0, 160)}`));
  p.on('pageerror', (e) => logs.push(`${vw}${query}: ${String(e).slice(0, 160)}`));
  await p.goto(`${base}/?preloader=0&gov=0&bg=0${query}`, { waitUntil: 'networkidle' });
  await p.waitForFunction(() => !!document.documentElement.dataset.lensReady);
  await p.waitForTimeout(500);
  return { ctx, p };
}
const toCon = (p) => p.evaluate(() => window.scrollTo(0, document.getElementById('contato').getBoundingClientRect().top + window.scrollY));
const limeY = (p) => p.evaluate(() => document.querySelector('#contato [data-lime]').style.transform);

// 1. estados do scrub (fixos)
for (const [cv, tag] of [[0, '0'], [0.5, '50'], [1, '100']]) {
  const { ctx, p } = await open(1440, 900, `&cv=${cv}`);
  await toCon(p);
  await p.waitForTimeout(400);
  await p.screenshot({ path: `${out}/1440-cv${tag}.png` });
  const y = await limeY(p);
  check(`cv=${cv}: fundo lime em ${tag}% do caminho`, cv === 0 ? /translate3d\(0px?, 100/.test(y) : cv === 1 ? /translate3d\(0px?, 0(\.0+)?%/.test(y) : /translate3d\(0px?, 5\d|translate3d\(0px?, 4\d/.test(y), y);
  await ctx.close();
}

// 2. estado final: conteúdo, canais, lente invertida
{
  const { ctx, p } = await open(1440, 900, '&cv=1');
  await toCon(p);
  await p.waitForTimeout(400);
  const info = await p.evaluate(() => {
    const s = document.getElementById('contato');
    const plain = s.querySelector('[data-lens-layer="plain"]');
    return {
      h2: s.querySelector('h2').textContent,
      cta: plain.querySelector('a[href^="https://wa.me/"]')?.textContent ?? null,
      icons: plain.querySelectorAll('li a, li button').length,
      handle: plain.querySelector('li span')?.textContent ?? null,
      emailInHtml: /@[a-z0-9-]+\.[a-z]{2,}/i.test(s.innerHTML.replace(/@[a-z0-9._]+(?=<\/span>)/gi, '')),
      top: plain.querySelector('a[href="#topo"]')?.textContent.trim() ?? null,
      foot: plain.textContent.includes('4PLAIN Studio · 2026'),
    };
  });
  check('Connection: frase e rodapé do Figma', info.h2 === 'SEU NEGÓCIO JÁ TEM VALOR. FALTA SER VISTO.' && info.foot && info.top === 'Voltar ao topo', JSON.stringify(info));
  if (expect === 'full') {
    check('canais configurados: CTA do WhatsApp, 3 ícones e @handle', info.cta?.includes('Falar no WhatsApp') && info.icons === 3 && info.handle?.startsWith('@'), JSON.stringify(info));
    check('e-mail não aparece inteiro no HTML', !info.emailInHtml);
  } else {
    check('sem variáveis de contato: nenhum botão de contato', info.cta === null && info.icons === 0 && info.handle === null, JSON.stringify(info));
  }
  await p.mouse.move(300, 300);
  await p.mouse.move(980, 330, { steps: 12 });
  await p.waitForTimeout(900);
  await p.screenshot({ path: `${out}/1440-lente.png` });
  const r = await p.evaluate(() => { const l = document.querySelector('#contato [data-lens-layer="revealed"]'); return { clip: l.style.clipPath.slice(0, 12), bg: getComputedStyle(l).backgroundColor, aria: l.getAttribute('aria-hidden'), n: l.querySelectorAll('a,button').length }; });
  check('lente invertida: camada revelada olive, decorativa, sem links', r.clip.startsWith('circle') && r.bg === 'rgb(18, 20, 4)' && r.aria === 'true' && r.n === 0, JSON.stringify(r));
  await ctx.close();
}

// 3. rolagem real: o lime sobe (translateY vai a 0)
{
  const { ctx, p } = await open(1440, 900);
  const top = await p.evaluate(() => document.getElementById('contato').getBoundingClientRect().top + window.scrollY);
  const seen = [];
  for (const dy of [-850, -600, -300, 0]) {
    await p.evaluate((y) => window.scrollTo(0, y), top + dy);
    await p.waitForTimeout(400);
    seen.push(parseFloat((await limeY(p)).replace(/translate3d\(0(px)?, /, '')) || 0);
  }
  console.log('translateY (%):', seen.join(', '));
  check('rolagem: o fundo lime sobe de forma monótona até 0', seen.every((v, i) => i === 0 || v <= seen[i - 1] + 0.01) && seen.at(-1) < 0.5 && seen[0] > 50);
  check('sem rolagem horizontal', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await ctx.close();
}

// 4. mobile
{
  const { ctx, p } = await open(390, 844, '&cv=1', { hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  await toCon(p);
  await p.waitForTimeout(500);
  await p.screenshot({ path: `${out}/390.png` });
  check('390: sem rolagem horizontal', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await ctx.close();
}

// 5. reduced motion: crossfade, sem transform
{
  const { ctx, p } = await open(1440, 900, '', { reducedMotion: 'reduce' });
  await toCon(p);
  await p.waitForTimeout(700);
  const s = await p.evaluate(() => { const l = document.querySelector('#contato [data-lime]'); return { t: l.style.transform, o: getComputedStyle(l).opacity }; });
  check('reduced motion: lime sem translate, visível por crossfade', s.t === '' && s.o === '1', JSON.stringify(s));
  await ctx.close();
}

// 6. sem JS
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  const p = await ctx.newPage();
  await p.goto(`${base}/`, { waitUntil: 'load' });
  const info = await p.evaluate(() => { const s = document.getElementById('contato'); return { h2: s.querySelector('h2')?.textContent, lime: s.querySelector('[data-lime]').style.transform === '' }; });
  check('sem JS: frase visível e fundo lime no lugar', info.h2 === 'SEU NEGÓCIO JÁ TEM VALOR. FALTA SER VISTO.' && info.lime, JSON.stringify(info));
  await ctx.close();
}

check('console sem erros', logs.length === 0, logs.slice(0, 3).join(' | '));
await b.close();
