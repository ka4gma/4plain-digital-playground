/**
 * Canal mínimo entre o controlador da lente e quem desenha por cima da camada plana (ex.: meio-tom da fonte).
 * O controlador emite dentro do próprio tick do gsap.ticker: quem assina desenha no mesmo quadro, sem RAF próprio.
 * `null` = lente fechada.
 */
export interface LensFrame {
  x: number;
  y: number;
  /** Raio visível da lente (px da camada). */
  r: number;
  /** Velocidade da lente (px/s). */
  vx: number;
  vy: number;
  /** false quando o governador de qualidade desliga o meio-tom. */
  halftone: boolean;
}

type Listener = (frame: LensFrame | null) => void;

const listeners = new Map<string, Set<Listener>>();

export function subscribeLens(scene: string, fn: Listener): () => void {
  let set = listeners.get(scene);
  if (!set) {
    set = new Set();
    listeners.set(scene, set);
  }
  set.add(fn);
  return () => {
    set.delete(fn);
  };
}

export function emitLens(scene: string, frame: LensFrame | null): void {
  const set = listeners.get(scene);
  if (!set) return;
  for (const fn of set) fn(frame);
}
