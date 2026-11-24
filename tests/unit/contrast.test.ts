import { describe, expect, it } from 'vitest';
import tokens from '../../figma/tokens.figma.json';

type Rgb = [number, number, number];
const hex = (h: string): Rgb => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rgb;
const lin = (c: number) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lum = ([r, g, b]: Rgb) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(hex(a)), lum(hex(b))].sort((m, n) => n - m) as [number, number];
  return (x + 0.05) / (y + 0.05);
};
const P = tokens.primitives as Record<string, string>;
const c = (name: string) => P[name]!;

/**
 * Pares texto/fundo realmente usados no site (docs/05 §4 e checklist C1). `min` = 4,5 para texto normal, 3 para texto grande (≥ 24 px)
 * ou componente gráfico. Pares abaixo do mínimo estão listados em `known` com o motivo (decisão registrada, não esquecimento).
 */
const pairs: Array<{ name: string; fg: string; bg: string; min: number }> = [
  { name: 'corpo e rótulos (neutral-500 sobre neutral-950)', fg: c('neutral-500'), bg: c('neutral-950'), min: 4.5 },
  { name: 'texto forte (neutral-300 sobre neutral-950)', fg: c('neutral-300'), bg: c('neutral-950'), min: 4.5 },
  { name: 'texto principal (neutral-100 sobre neutral-950)', fg: c('neutral-100'), bg: c('neutral-950'), min: 4.5 },
  { name: 'links e selos lime sobre neutral-950', fg: c('lime-500'), bg: c('neutral-950'), min: 4.5 },
  { name: 'texto olive sobre lime (camada revelada, Connection, Bio)', fg: c('olive-950'), bg: c('lime-500'), min: 4.5 },
  { name: 'texto claro sobre olive (lente invertida)', fg: c('neutral-150'), bg: c('olive-950'), min: 4.5 },
  { name: 'lime sobre olive (Bio revelada)', fg: c('lime-500'), bg: c('olive-950'), min: 4.5 },
  { name: 'display apagado #666 sobre neutral-950 (texto ≥ 24 px)', fg: c('neutral-600'), bg: c('neutral-950'), min: 3 },
  { name: 'lime-800 sobre lime: só contorno decorativo (Bio plano), sem texto', fg: c('lime-800'), bg: c('lime-500'), min: 1.5 },
];

describe('contraste dos pares texto/fundo', () => {
  for (const p of pairs) {
    it(`${p.name} ≥ ${p.min}:1`, () => {
      expect(ratio(p.fg, p.bg)).toBeGreaterThanOrEqual(p.min);
    });
  }

  it('pares conhecidos abaixo de 4,5:1, com decisão registrada', () => {
    // título do Hero a 60 % de opacidade (pedido do usuário): ~#3d3d3d sobre #050505 ≈ 1,9:1, abaixo de 3:1 (informado ao usuário).
    expect(ratio('#3d3d3d', c('neutral-950'))).toBeLessThan(3);
    // texto de apoio #8a8a8a sobre um ponto da textura (#2b2b2b): ≈ 4,1:1; a textura é decorativa e cobre só parte do fundo.
    expect(ratio(c('neutral-500'), '#2b2b2b')).toBeGreaterThan(3.5);
    expect(ratio(c('neutral-500'), '#2b2b2b')).toBeLessThan(4.5);
  });
});
