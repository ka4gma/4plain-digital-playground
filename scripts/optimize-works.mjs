// Otimiza as imagens originais de Works (assets-src/figma-raw, exportadas do Figma) para public/works em webp.
// Origem e direitos: ver assets-src/SOURCES.md (não verificados). Uso: node scripts/optimize-works.mjs
import sharp from 'sharp';
import { statSync } from 'node:fs';

const src = 'assets-src/figma-raw';
const out = 'public/works';
const jobs = [
  ['eixo-raw-1.png', 'metodo-eixo.webp', { width: 1536, q: 78 }],
  ['bicho-raw.png', 'bicho-de-casa.webp', { width: 1600, q: 80 }],
  ['pt-desktop-raw.png', 'personal-trainer.webp', { width: 1440, q: 78 }],
  ['pt-mobile-raw.png', 'personal-trainer-mobile.webp', { width: 780, q: 80 }],
  // página de links: só a coluna central (x 420–1020), que é onde está o conteúdo
  ['bio-raw.png', 'bio-4plain.webp', { width: 600, q: 82, extract: { left: 420, top: 0, width: 600, height: 1318 } }],
];
for (const [i, o, opt] of jobs) {
  let p = sharp(`${src}/${i}`);
  if (opt.extract) p = p.extract(opt.extract);
  const info = await p.resize({ width: opt.width, withoutEnlargement: true }).webp({ quality: opt.q, effort: 5 }).toFile(`${out}/${o}`);
  console.log(o, `${info.width}x${info.height}`, `${(statSync(`${out}/${o}`).size / 1024).toFixed(0)} KB`);
}
