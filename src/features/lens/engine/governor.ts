/**
 * Governador de qualidade (docs/02-LENS.md §5.7). Máquina de estados pura.
 * Degraus: 0 completo · 1 sem ampliação e sem squash · 2 raio limitado · 3 sem inércia (segue direto) e sem meio-tom da fonte · 4 lente desligada.
 */
export type Tier = 0 | 1 | 2 | 3 | 4;

export interface TierFlags {
  readonly magnify: boolean;
  readonly squash: boolean;
  readonly maxRadius: number;
  readonly spring: boolean;
  readonly off: boolean;
  /** Meio-tom da fonte: decorativo, é a primeira coisa a sair quando o quadro pesa. */
  readonly halftone: boolean;
}

export function tierFlags(tier: Tier): TierFlags {
  return {
    magnify: tier < 1,
    squash: tier < 1,
    maxRadius: tier >= 2 ? 520 : Number.POSITIVE_INFINITY,
    spring: tier < 3,
    off: tier >= 4,
    halftone: tier < 3,
  };
}

export interface GovernorOptions {
  /** Tamanho da janela de quadros. */
  readonly window: number;
  /** p95 acima disso (ms) desce um degrau. */
  readonly badMs: number;
  /** p95 abaixo disso (ms) por `recoverAfterMs` sobe um degrau. Precisa ficar acima do quadro de 60 Hz (16,7 ms), senão nunca recupera. */
  readonly goodMs: number;
  readonly recoverAfterMs: number;
  /** Intervalo mínimo entre mudanças (ms). */
  readonly cooldownMs: number;
}

export const DEFAULT_GOVERNOR: GovernorOptions = { window: 60, badMs: 22, goodMs: 19, recoverAfterMs: 5000, cooldownMs: 1000 };

export interface Governor {
  readonly tier: Tier;
  /** Registra o tempo de um quadro (ms) e devolve o degrau atual. */
  push(frameMs: number, nowMs: number): Tier;
  reset(): void;
}

export function percentile(values: readonly number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.floor(sorted.length * p));
  return sorted[idx] as number;
}

export function createGovernor(options: GovernorOptions = DEFAULT_GOVERNOR): Governor {
  let tier: Tier = 0;
  let frames: number[] = [];
  let lastChange = Number.NEGATIVE_INFINITY;
  let goodSince: number | null = null;

  return {
    get tier() {
      return tier;
    },
    push(frameMs, nowMs) {
      frames.push(frameMs);
      if (frames.length > options.window) frames.shift();
      if (frames.length < options.window) return tier;
      const p95 = percentile(frames, 0.95);

      if (p95 > options.badMs) {
        goodSince = null;
        if (tier < 4 && nowMs - lastChange >= options.cooldownMs) {
          tier = (tier + 1) as Tier;
          lastChange = nowMs;
          frames = [];
        }
      } else if (p95 < options.goodMs) {
        goodSince ??= nowMs;
        if (tier > 0 && nowMs - goodSince >= options.recoverAfterMs && nowMs - lastChange >= options.cooldownMs) {
          tier = (tier - 1) as Tier;
          lastChange = nowMs;
          goodSince = nowMs;
          frames = [];
        }
      } else {
        goodSince = null;
      }
      return tier;
    },
    reset() {
      tier = 0;
      frames = [];
      lastChange = Number.NEGATIVE_INFINITY;
      goodSince = null;
    },
  };
}
