import { describe, expect, it } from 'vitest';
import { manifesto } from '@/data/content.pt-br';
import { HOLD_END, litAmount, litCount, splitWords, usefulProgress } from '@/features/scenes/manifesto/progress';

const words = splitWords(manifesto.text.text, manifesto.emphasis);

describe('manifesto: palavras e destaques', () => {
  it('são 25 palavras, na ordem do Figma', () => {
    expect(words).toHaveLength(25);
    expect(words.map((w) => w.text).join(' ')).toBe(manifesto.text.text);
  });

  it('os destaques são VALOR., VISTOS e 4PLAIN (lime no Figma)', () => {
    expect(words.filter((w) => w.emphasis).map((w) => w.text)).toEqual(['VALOR.', 'VISTOS', '4PLAIN']);
  });
});

describe('manifesto: progresso → palavras acesas', () => {
  const n = words.length;

  it('estados do Figma: 12 % = 3 palavras (TODO NEGÓCIO TEM), 55 % ≈ 14 (até DISTÂNCIA), 100 % = todas', () => {
    expect(litCount(0.12, n)).toBe(3);
    expect(words[litCount(0.12, n) - 1]?.text).toBe('TEM');
    expect(litCount(0.56, n)).toBe(14);
    expect(words[litCount(0.56, n) - 1]?.text).toBe('DISTÂNCIA');
    expect(litCount(1, n)).toBe(n);
    expect(litCount(0, n)).toBe(0);
  });

  it('cada palavra acende de forma contínua ao longo da sua fatia', () => {
    expect(litAmount(0.5 / n, 0, n)).toBeCloseTo(0.5, 10);
    expect(litAmount(0, 0, n)).toBe(0);
    expect(litAmount(1 / n, 0, n)).toBe(1);
    expect(litAmount(1 / n, 1, n)).toBe(0);
  });

  it('é monótono e limitado a 0..1', () => {
    let prev = 0;
    for (let p = 0; p <= 1.0001; p += 0.01) {
      const v = litAmount(p, 7, n);
      expect(v).toBeGreaterThanOrEqual(prev - 1e-12);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
      prev = v;
    }
  });

  it('o repouso final: o texto fica todo aceso antes de o pin soltar', () => {
    expect(usefulProgress(1 - HOLD_END)).toBe(1);
    expect(usefulProgress(1)).toBe(1);
    expect(usefulProgress(0)).toBe(0);
    expect(usefulProgress(0.45)).toBeCloseTo(0.5, 10);
  });

  it('contagem zero não quebra', () => {
    expect(litAmount(0.5, 0, 0)).toBe(0);
    expect(litCount(0.5, 0)).toBe(0);
  });
});
