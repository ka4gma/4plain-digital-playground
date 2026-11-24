import { describe, expect, it } from 'vitest';
import { letterRide, MAX_DY_PX, MAX_ROT_DEG, waveFieldPaths, waveAt } from '@/lib/wave';
import { atRest, stepSpring, type Spring } from '@/features/lens/engine/spring';
import { createGovernor, percentile, tierFlags } from '@/features/lens/engine/governor';
import { coverRadius, ellipseHitsRect, lensClip, squashFactors } from '@/features/lens/engine/clip';

describe('wave', () => {
  it('começa e termina em 0 (pontas da cúbica aprovada)', () => {
    expect(waveAt(0)).toBeCloseTo(0, 5);
    expect(waveAt(1)).toBeCloseTo(0, 5);
  });

  it('trava fora de [0, 1]', () => {
    expect(waveAt(-3)).toBe(waveAt(0));
    expect(waveAt(7)).toBe(waveAt(1));
  });

  it('letterRide respeita os limites de 30 px e 3° em qualquer fase', () => {
    const centers = Array.from({ length: 6 }, (_, i) => (i + 0.5) / 6);
    for (const fontPx of [180, 300, 560]) {
      for (let phase = -0.4; phase <= 0.4; phase += 0.05) {
        for (const r of letterRide({ centers, phase, fontPx, widthPx: 1300 })) {
          expect(Math.abs(r.dyEm * fontPx)).toBeLessThanOrEqual(MAX_DY_PX + 1e-9);
          expect(Math.abs(r.rotDeg)).toBeLessThanOrEqual(MAX_ROT_DEG + 1e-9);
        }
      }
    }
  });

  it('linha de base reta quando a amplitude da onda é nula (pontas)', () => {
    const [first] = letterRide({ centers: [0], phase: 0, fontPx: 300, widthPx: 1300 });
    expect(Math.abs(first?.dyEm ?? 1)).toBeLessThan(0.01);
  });

  it('waveFieldPaths gera uma curva por eixo, com a forma da cúbica de 17:3', () => {
    const paths = waveFieldPaths(1440, [100, 200, 300, 400, 500, 600, 700]);
    expect(paths).toHaveLength(7);
    expect(paths[0]).toBe('M 0 100 C 360 172 1080 28 1440 100');
    expect(paths.every((p) => p.startsWith('M 0 '))).toBe(true);
  });
});

describe('spring', () => {
  const params = { mass: 1, stiffness: 200, damping: 28 };

  it('converge para o alvo e repousa', () => {
    const s: Spring = { x: 0, v: 0 };
    for (let i = 0; i < 300; i += 1) stepSpring(s, 100, params, 1 / 60);
    expect(s.x).toBeCloseTo(100, 1);
    expect(atRest(s, 100)).toBe(true);
  });

  it('é estável com dt grande (subpassos)', () => {
    const s: Spring = { x: 0, v: 0 };
    stepSpring(s, 100, params, 0.5);
    expect(Number.isFinite(s.x)).toBe(true);
    expect(Math.abs(s.x)).toBeLessThan(1000);
  });
});

describe('governor', () => {
  const opts = { window: 10, badMs: 22, goodMs: 14, recoverAfterMs: 1000, cooldownMs: 100 };

  it('desce de degrau com quadros lentos e sobe após recuperar', () => {
    const g = createGovernor(opts);
    let now = 0;
    for (let i = 0; i < 12; i += 1) g.push(40, (now += 40));
    expect(g.tier).toBeGreaterThanOrEqual(1);
    const low = g.tier;
    for (let i = 0; i < 400; i += 1) g.push(8, (now += 8));
    expect(g.tier).toBeLessThan(low);
  });

  it('nunca passa de 4', () => {
    const g = createGovernor(opts);
    let now = 0;
    for (let i = 0; i < 500; i += 1) g.push(80, (now += 80));
    expect(g.tier).toBe(4);
  });

  it('não muda sem janela completa', () => {
    const g = createGovernor(opts);
    for (let i = 0; i < 5; i += 1) g.push(100, i * 100);
    expect(g.tier).toBe(0);
  });

  it('tierFlags desliga efeitos em ordem', () => {
    expect(tierFlags(0)).toMatchObject({ magnify: true, squash: true, spring: true, off: false });
    expect(tierFlags(1)).toMatchObject({ magnify: false, squash: false, spring: true });
    expect(tierFlags(2).maxRadius).toBe(520);
    expect(tierFlags(3).spring).toBe(false);
    expect(tierFlags(4).off).toBe(true);
  });

  it('percentile', () => {
    expect(percentile([], 0.95)).toBe(0);
    expect(percentile([1, 2, 3, 4, 100], 0.95)).toBe(100);
  });
});

describe('clip', () => {
  it('círculo quando rx = ry, elipse quando há squash', () => {
    expect(lensClip(10, 20, 100, 100)).toBe('circle(100px at 10px 20px)');
    expect(lensClip(10, 20, 106, 94)).toBe('ellipse(106px 94px at 10px 20px)');
  });

  it('coverRadius alcança o canto mais distante', () => {
    expect(coverRadius(0, 0, 300, 400)).toBeCloseTo(500, 5);
  });

  it('squash limitado a max e simétrico em volume', () => {
    const { sx, sy } = squashFactors(5000, 0, 1000, 0.06);
    expect(sx).toBeCloseTo(1.06, 5);
    expect(sy).toBeCloseTo(0.94, 5);
    expect(squashFactors(0, 0, 1000, 0.06)).toEqual({ sx: 1, sy: 1 });
  });

  it('ellipseHitsRect: dentro, tangente, fora e histerese', () => {
    const rect = { l: 100, t: 0, r: 180, b: 40 };
    expect(ellipseHitsRect(140, 20, 50, 50, rect)).toBe(true); // centro no retângulo
    expect(ellipseHitsRect(260, 20, 100, 100, rect)).toBe(true); // borda a 80 < 100
    expect(ellipseHitsRect(300, 20, 100, 100, rect)).toBe(false); // borda a 120 > 100
    expect(ellipseHitsRect(280, 20, 100, 100, rect)).toBe(false); // exatamente na borda: não toca
    expect(ellipseHitsRect(282, 20, 100, 100, rect, 1.06)).toBe(true); // histerese mantém
    expect(ellipseHitsRect(140, 20, 0, 0, rect)).toBe(false);
    // elipse achatada: raio vertical menor não alcança um retângulo acima
    expect(ellipseHitsRect(140, 120, 100, 40, rect)).toBe(false);
  });
});
