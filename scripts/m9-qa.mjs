// QA do M9 (checklist de qualidade): SEO técnico, estrutura, overflow nas 4 larguras, axe-core (WCAG 2.x A/AA) por largura, capturas por cena.
// axe-core vem de node_modules (já instalado como dependência transitiva); nada foi adicionado ao projeto. Só leitura.
import { chromium } from '@playwright/test';
import path from 'node:path';
import os from 'node:os';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const base = process.env.BASE ?? 'http://127.0.0.1:3102';
const out = 'docs/evidence/m9';
mkdirSync(out, { recursive: true });
const require = createRequire(import.meta.url);
const axeSrc = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const shell = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe');
const b = await chromium.launch({ executablePath: shell, args: ['--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const logs = [];
const check = (n, ok, d = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}  ${d}`);
const widths = [[390, 844], [768, 1024], [1024, 768], [1440, 900]];
const scenes = ['topo', 'manifesto', 'trabalhos', 'processo', 'processo-mapa', 'capacidades', 'contato'];
const axeReport = {};

// 1. arquivos de SEO
{
  const r = await fetch(`${base}/robots.txt`);
  const t = await r.text();
  check('robots.txt 200 e permite tudo', r.ok && /Allow: \//.test(t), t.replace(/\n/g, ' | ').slice(0, 80));
  const s = await fetch(`${base}/sitemap.xml`);
  check('sitemap.xml responde (vazio sem NEXT_PUBLIC_SITE_URL)', s.ok, String(s.status));
  const og = await fetch(`${base}/opengraph-image`);
  const ogb = Buffer.from(await og.arrayBuffer());
  check('opengraph-image 200, PNG 1200×630', og.ok && og.headers.get('content-type') === 'image/png' && ogb.readUInt32BE(16) === 1200 && ogb.readUInt32BE(20) === 630, `${og.status} ${ogb.length}B`);
  const ic = await fetch(`${base}/icon`);
  check('icon (aba) 200 PNG', ic.ok && ic.headers.get('content-type') === 'image/png', String(ic.status));
}

for (const [vw, vh] of widths) {
  const ctx = await b.newContext({ viewport: { width: vw, height: vh }, ...(vw < 768 ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}) });
  const p = await ctx.newPage();
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !m.text().includes('GL Driver') && !m.text().includes('ReadPixels') && logs.push(`${vw}: ${m.text().slice(0, 160)}`));
  p.on('pageerror', (e) => logs.push(`${vw}: ${String(e).slice(0, 160)}`));
  p.on('requestfailed', (r) => logs.push(`${vw}: falha ${r.url().slice(0, 100)}`));
  p.on('response', (r) => r.status() >= 400 && logs.push(`${vw}: ${r.status()} ${r.url().slice(0, 100)}`));
  await p.goto(`${base}/?preloader=0&gov=0`, { waitUntil: 'networkidle' });
  await p.waitForFunction(() => !!document.documentElement.dataset.lensReady);
  await p.waitForTimeout(800);

  const doc = await p.evaluate(() => {

    const levels = [...document.querySelectorAll('main h1, main h2, main h3')].filter((e) => !e.closest('[aria-hidden="true"]')).map((e) => Number(e.tagName[1]));
    const skips = levels.some((l, i) => i > 0 && l - levels[i - 1] > 1);
    const meta = (n) => document.querySelector(`meta[name="${n}"]`)?.content ?? null;
    const og = (n) => document.querySelector(`meta[property="${n}"]`)?.content ?? null;
    let ld = null;
    try { ld = JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent); } catch { ld = 'inválido'; }
    return {
      lang: document.documentElement.lang,
      title: document.title,
      desc: meta('description'),
      ogTitle: og('og:title'),
      ogImage: og('og:image'),
      robots: meta('robots'),
      icon: !!document.querySelector('link[rel~="icon"]'),
      h1: document.querySelectorAll('main h1').length,
      skips,
      imgs: [...document.images].filter((i) => i.complete && i.naturalWidth === 0).length,
      noAlt: [...document.images].filter((i) => !i.hasAttribute('alt')).length,
      overflow: document.documentElement.scrollWidth > window.innerWidth,
      ld: typeof ld === 'object' ? { types: (ld['@graph'] ?? [ld]).map((n) => n['@type']), name: (ld['@graph'] ?? [ld])[0].name, hasUrl: (ld['@graph'] ?? [ld]).some((n) => 'url' in n) } : ld,
      ids: (() => { const ids = [...document.querySelectorAll('[id]')].map((e) => e.id); return ids.length - new Set(ids).size; })(),
      focusOnLoad: document.activeElement === document.body,
    };
  });
  if (vw === 1440) {
    check('SEO: lang pt-BR, title, description, OG, robots, ícone', doc.lang === 'pt-BR' && doc.title.startsWith('4PLAIN Studio') && !!doc.desc && !!doc.ogTitle && !!doc.ogImage && doc.robots?.includes('index') && doc.icon, JSON.stringify({ l: doc.lang, t: doc.title, og: !!doc.ogImage, ic: doc.icon }));
    check('JSON-LD válido (Organization + WebSite, sem URL inventada)', doc.ld && doc.ld.types?.includes('Organization') && doc.ld.types?.includes('WebSite') && doc.ld.name === '4PLAIN Studio' && !doc.ld.hasUrl, JSON.stringify(doc.ld));
    check('sem foco no carregamento', doc.focusOnLoad);
  }
  check(`${vw}: um h1, hierarquia sem saltos, sem ids duplicados, sem imagem quebrada`, doc.h1 === 1 && !doc.skips && doc.ids === 0 && doc.imgs === 0 && doc.noAlt === 0, JSON.stringify({ h1: doc.h1, skips: doc.skips, dup: doc.ids, img: doc.imgs }));
  check(`${vw}: sem overflow horizontal`, !doc.overflow);

  // teclado: primeiro Tab = skip link; foco visível
  await p.keyboard.press('Tab');
  const tab = await p.evaluate(() => { const a = document.activeElement; return { txt: a?.textContent?.trim().slice(0, 30), vis: a ? getComputedStyle(a).transform !== 'matrix(1, 0, 0, 1, 0, 0)' && true : false, ring: a ? getComputedStyle(a).outlineStyle : null }; });
  check(`${vw}: primeiro Tab é o link "Ir para o conteúdo"`, tab.txt === 'Ir para o conteúdo', JSON.stringify(tab));
  await p.evaluate(() => document.activeElement?.blur());

  // axe (documento inteiro)
  await p.evaluate((src) => { const s = document.createElement('script'); s.textContent = src; document.head.appendChild(s); }, axeSrc);
  const res = await p.evaluate(async () => {
    const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }, resultTypes: ['violations'] });
    return r.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, sample: v.nodes.slice(0, 3).map((n) => n.target.join(' ').slice(0, 90)), help: v.help }));
  });
  axeReport[vw] = res;
  const bad = res.filter((v) => v.impact === 'critical' || v.impact === 'serious');
  check(`${vw}: axe sem violações critical/serious`, bad.length === 0, bad.map((v) => `${v.id}×${v.n}`).join(', ') || `(${res.length} menores: ${res.map((v) => v.id).join(', ')})`);

  // capturas por cena
  mkdirSync(`${out}/${vw}`, { recursive: true });
  for (const id of scenes) {
    await p.evaluate((i) => window.scrollTo(0, document.getElementById(i).getBoundingClientRect().top + window.scrollY + (i === 'processo' ? 20 : 0)), id);
    await p.waitForTimeout(700);
    await p.screenshot({ path: `${out}/${vw}/${id}.png` });
  }
  await ctx.close();
}

writeFileSync(`${out}/axe.json`, JSON.stringify(axeReport, null, 2));
check('console/rede sem erros em nenhuma largura', logs.length === 0, logs.slice(0, 4).join(' | '));
await b.close();
