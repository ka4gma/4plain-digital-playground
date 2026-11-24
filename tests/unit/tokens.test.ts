import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

interface Tokens {
  primitives: Record<string, string>;
  lens: { modes: string[]; tokens: Record<string, string[]> };
}

const tokens = JSON.parse(readFileSync(new URL('../../figma/tokens.figma.json', import.meta.url), 'utf8')) as Tokens;

function luminance(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * (c[0] ?? 0) + 0.7152 * (c[1] ?? 0) + 0.0722 * (c[2] ?? 0);
}

function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

function resolve(token: string, modeIndex: number): string {
  const name = tokens.lens.tokens[token]?.[modeIndex];
  const hex = name ? tokens.primitives[name] : undefined;
  if (!hex) throw new Error(`token sem valor: ${token}[${modeIndex}]`);
  return hex;
}

describe('contraste dos tokens por modo (docs/05-QUALITY.md §4)', () => {
  tokens.lens.modes.forEach((mode, i) => {
    it(`${mode}: texto de corpo e forte passam AA (4,5:1) sobre a superfície`, () => {
      const surface = resolve('surface', i);
      expect(contrast(resolve('text-body', i), surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(resolve('text-strong', i), surface)).toBeGreaterThanOrEqual(4.5);
    });

    it(`${mode}: texto de display passa 3:1 (só texto grande)`, () => {
      expect(contrast(resolve('text-display', i), resolve('surface', i))).toBeGreaterThanOrEqual(3);
    });
  });
});
