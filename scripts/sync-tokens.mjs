// Gera src/styles/tokens.css e src/motion/tokens.generated.ts a partir de figma/tokens.figma.json.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = JSON.parse(readFileSync(path.join(root, 'figma/tokens.figma.json'), 'utf8'));
const lines = [];
const out = (s = '') => lines.push(s);

out('/* GERADO por scripts/sync-tokens.mjs a partir de figma/tokens.figma.json. Não editar à mão. */');
out(':root {');
for (const [k, v] of Object.entries(src.primitives)) out(`  --${k}: ${v};`);
out();
for (const [k, v] of Object.entries(src.static.color)) out(`  --ps-${k}: var(--${v});`);
for (const [k, v] of Object.entries(src.static.layout)) out(`  --ps-${k}: ${v}px;`);
const m = src.static.motion;
for (const [k, v] of Object.entries(m.duration)) out(`  --ps-duration-${k}: ${v}ms;`);
out(`  --ps-stagger: ${m.stagger}ms;`);
out(`  --ps-ease-out: ${m.ease.out};`);
out(`  --ps-ease-in-out: ${m.ease.inOut};`);
out('}');
out();

const all = { ...src.lens.tokens, ...src.lens.codeOnly };
src.lens.modes.forEach((mode, i) => {
  const sel = mode === 'plain' ? ':root,\n[data-lens-layer="plain"]' : `[data-lens-layer="${mode}"]`;
  out(`${sel} {`);
  for (const [k, vals] of Object.entries(all)) out(`  --ps-${k}: var(--${vals[i]});`);
  out('}');
  out();
});
writeFileSync(path.join(root, 'src/styles/tokens.css'), lines.join('\n'));

const ts = `// GERADO por scripts/sync-tokens.mjs a partir de figma/tokens.figma.json. Não editar à mão.
export const motionTokens = ${JSON.stringify(m, null, 2)} as const;

export const layoutTokens = ${JSON.stringify(src.static.layout, null, 2)} as const;
`;
writeFileSync(path.join(root, 'src/motion/tokens.generated.ts'), ts);
console.log('tokens.css e tokens.generated.ts gerados');
