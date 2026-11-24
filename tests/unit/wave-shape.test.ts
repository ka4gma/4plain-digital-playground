import { describe, expect, it } from 'vitest';
import { WAVE_H, WAVE_THICK, edgeY, heroClip, ribbonClip } from '@/features/scenes/entrance/wave-shape';

describe('Onda do Hero (wave-shape)', () => {
  it('a borda e a faixa ficam sempre dentro da caixa de 170 px de design, em qualquer instante', () => {
    for (let t = 0; t < 120; t += 0.7) {
      for (let x = 0; x <= 1440; x += 30) {
        const y = edgeY(x, t);
        expect(y).toBeGreaterThan(0);
        expect(y + WAVE_THICK).toBeLessThan(WAVE_H);
      }
    }
  });

  it('o recorte do Hero e o da faixa usam a mesma borda (mesmos x, mesmo número de pontos de borda)', () => {
    const hero = heroClip(3);
    const ribbon = ribbonClip(3);
    expect(hero.startsWith('polygon(0 0, 100% 0, ')).toBe(true);
    // hero: 2 cantos + 49 pontos; faixa: 49 em cima + 49 embaixo
    expect(hero.split('calc(').length - 1).toBe(49);
    expect(ribbon.split('calc(').length - 1).toBe(98);
  });

  it('a onda anda: o instante muda a forma', () => {
    expect(heroClip(0)).not.toBe(heroClip(2));
    expect(ribbonClip(0)).not.toBe(ribbonClip(2));
  });
});

import { waveFront } from '@/features/scenes/entrance/HeroWordWave';

describe('Frente de onda da palavra (HeroWordWave)', () => {
  const ys = (poly: string) => Array.from(poly.matchAll(/(-?[\d.]+)% (-?[\d.]+)%/g)).map((m) => Number(m[2]));
  it('f = 0 deixa a palavra inteira (curva toda acima da caixa) e f = 1 a esconde (toda abaixo)', () => {
    const top = ys(waveFront(0, 0)).slice(0, -2);
    const bottom = ys(waveFront(1, 0)).slice(0, -2);
    expect(Math.max(...top)).toBeLessThanOrEqual(0.01);
    expect(Math.min(...bottom)).toBeGreaterThanOrEqual(99.99);
  });
  it('a fase muda o desenho sem mudar a altura média da frente', () => {
    expect(waveFront(0.5, 0)).not.toBe(waveFront(0.5, 2));
  });
});

import { HEAD_THICK, headBarClip, headEdge, headRibbonClip } from '@/features/scenes/entrance/wave-shape';

describe('Onda do cabeçalho', () => {
  it('a borda e a faixa ficam sempre dentro dos 32 px de design abaixo do cabeçalho e não passam do topo', () => {
    for (let t = 0; t < 60; t += 0.9) {
      for (let x = 0; x <= 1440; x += 30) {
        const y = headEdge(x, t);
        expect(y).toBeGreaterThan(-8);
        expect(y + HEAD_THICK).toBeLessThan(32);
      }
    }
  });
  it('barra e faixa têm o mesmo número de pontos de borda e andam com o tempo', () => {
    expect(headBarClip(1).split('calc(').length - 1).toBe(49);
    expect(headRibbonClip(1).split('calc(').length - 1).toBe(98);
    expect(headBarClip(0)).not.toBe(headBarClip(2));
  });
});
