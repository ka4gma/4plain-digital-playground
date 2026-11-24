import { describe, expect, it, vi } from 'vitest';
import { emitLens, subscribeLens, type LensFrame } from '@/features/lens/lens-bus';

describe('lens-bus', () => {
  const frame: LensFrame = { x: 10, y: 20, r: 80, vx: 1, vy: 2, halftone: true };

  it('entrega o quadro só à cena assinada', () => {
    const a = vi.fn();
    const b = vi.fn();
    const offA = subscribeLens('a', a);
    const offB = subscribeLens('b', b);
    emitLens('a', frame);
    expect(a).toHaveBeenCalledWith(frame);
    expect(b).not.toHaveBeenCalled();
    offA();
    offB();
  });

  it('null avisa que a lente fechou', () => {
    const fn = vi.fn();
    const off = subscribeLens('c', fn);
    emitLens('c', null);
    expect(fn).toHaveBeenCalledWith(null);
    off();
  });

  it('cancelar a assinatura para de entregar', () => {
    const fn = vi.fn();
    subscribeLens('d', fn)();
    emitLens('d', frame);
    expect(fn).not.toHaveBeenCalled();
  });

  it('emitir sem assinantes não falha', () => {
    expect(() => emitLens('nenhuma', frame)).not.toThrow();
  });
});
