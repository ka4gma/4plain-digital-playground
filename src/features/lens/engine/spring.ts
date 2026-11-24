export interface Spring {
  x: number;
  v: number;
}

export interface SpringParams {
  readonly mass: number;
  readonly stiffness: number;
  readonly damping: number;
}

const MAX_STEP = 1 / 120;

/**
 * Mola amortecida, integrador semi-implícito em subpassos (estável para dt grande).
 * Unidades: px e segundos.
 */
export function stepSpring(s: Spring, target: number, p: SpringParams, dt: number): void {
  const steps = Math.max(1, Math.ceil(dt / MAX_STEP));
  const h = dt / steps;
  for (let i = 0; i < steps; i += 1) {
    const a = (p.stiffness * (target - s.x) - p.damping * s.v) / p.mass;
    s.v += a * h;
    s.x += s.v * h;
  }
}

export function atRest(s: Spring, target: number, posEps = 0.05, velEps = 0.5): boolean {
  return Math.abs(target - s.x) < posEps && Math.abs(s.v) < velEps;
}
