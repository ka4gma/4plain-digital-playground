import { describe, expect, it } from 'vitest';
import { combineProgress, coverRadius, irisPath, stepShown } from '@/features/preloader/progress';

describe('preloader: progresso real', () => {
  it('nada carregado = 0; tudo carregado = 1', () => {
    expect(combineProgress({ fonts: { done: 0, total: 4 }, images: { done: 0, total: 0 }, loaded: false })).toBe(0);
    expect(combineProgress({ fonts: { done: 4, total: 4 }, images: { done: 2, total: 2 }, loaded: true })).toBeCloseTo(1, 10);
  });

  it('sem imagens, o peso delas vai para as fontes (fontes prontas + load = 1)', () => {
    expect(combineProgress({ fonts: { done: 4, total: 4 }, images: { done: 0, total: 0 }, loaded: true })).toBeCloseTo(1, 10);
    expect(combineProgress({ fonts: { done: 4, total: 4 }, images: { done: 0, total: 0 }, loaded: false })).toBeCloseTo(0.85, 10);
  });

  it('é monótono em cada entrada', () => {
    const base = { fonts: { done: 1, total: 4 }, images: { done: 1, total: 3 }, loaded: false };
    const more = combineProgress({ ...base, fonts: { done: 2, total: 4 } });
    expect(more).toBeGreaterThan(combineProgress(base));
    expect(combineProgress({ ...base, loaded: true })).toBeGreaterThan(combineProgress(base));
  });

  it('total zero de fontes não divide por zero', () => {
    expect(Number.isFinite(combineProgress({ fonts: { done: 0, total: 0 }, images: { done: 0, total: 0 }, loaded: false }))).toBe(true);
  });
});

describe('preloader: número mostrado', () => {
  it('nunca volta atrás e nunca passa do alvo', () => {
    expect(stepShown(0.5, 0.3, 0.016)).toBe(0.5);
    expect(stepShown(0.2, 0.25, 1)).toBeLessThanOrEqual(0.25);
  });

  it('limita a velocidade: tudo em cache não pula de 0 a 100 num quadro', () => {
    const v = stepShown(0, 1, 0.016);
    expect(v).toBeGreaterThan(0);
    expect(v).toBeLessThanOrEqual(2.4 * 0.016 + 1e-9);
  });

  it('chega a 1 em tempo finito', () => {
    let s = 0;
    let t = 0;
    while (s < 0.995 && t < 10) {
      s = stepShown(s, 1, 1 / 60);
      t += 1 / 60;
    }
    expect(t).toBeLessThan(2);
    expect(t).toBeGreaterThan(0.35);
  });
});

describe('íris', () => {
  it('cobre o retângulo a partir de qualquer ponto', () => {
    expect(coverRadius(1440, 900, 720, 450)).toBeGreaterThan(Math.hypot(720, 450));
    expect(coverRadius(1440, 900, 0, 0)).toBeGreaterThan(Math.hypot(1440, 900));
  });

  it('path evenodd tem a tampa e o furo', () => {
    const p = irisPath(100, 50, 50, 25, 10);
    expect(p.startsWith('path(evenodd, "M0 0H100V50H0Z')).toBe(true);
    expect(p).toContain('A10 10 0 1 0');
  });

  it('raio zero vira um furo mínimo (path válido)', () => {
    expect(irisPath(100, 50, 50, 25, 0)).toContain('A0.01 0.01');
  });
});
