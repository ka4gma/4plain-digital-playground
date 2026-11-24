/**
 * Onda da marca: cúbica do nó "Wave Shape" de 17:3 (Figma aUAXsTdOmQ82XpDjuRX77t).
 * P0 (0, 20.78) · P1 (360, 92.78) · P2 (1080, −51.21) · P3 (1440, 20.78), em 1440 de largura.
 */
const X1 = 360;
const X2 = 1080;
const X3 = 1440;
const Y0 = 20.78;
const Y1 = 92.78;
const Y2 = -51.21;
const Y3 = 20.78;
/** Normalização usada no desenho aprovado: (y − Y0) / 22. */
const NORM = 22;
const SAMPLES = 400;

interface Sample {
  readonly u: number;
  readonly w: number;
}

const TABLE: readonly Sample[] = Array.from({ length: SAMPLES + 1 }, (_, i) => {
  const t = i / SAMPLES;
  const a = (1 - t) ** 3;
  const b = 3 * (1 - t) ** 2 * t;
  const c = 3 * (1 - t) * t * t;
  const d = t ** 3;
  return { u: (b * X1 + c * X2 + d * X3) / X3, w: (a * Y0 + b * Y1 + c * Y2 + d * Y3 - Y0) / NORM };
});

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Valor da onda em u ∈ [0, 1] (fora disso, trava nas pontas). Positivo = para baixo. */
export function waveAt(u: number): number {
  const x = clamp(u, 0, 1);
  let lo = 0;
  let hi = TABLE.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if ((TABLE[mid] as Sample).u <= x) lo = mid;
    else hi = mid;
  }
  const a = TABLE[lo] as Sample;
  const b = TABLE[hi] as Sample;
  const span = b.u - a.u;
  return span === 0 ? a.w : a.w + ((x - a.u) / span) * (b.w - a.w);
}

export const MAX_DY_PX = 30;
export const MAX_ROT_DEG = 3;

export interface LetterRide {
  /** Deslocamento vertical em em (positivo = para baixo). */
  readonly dyEm: number;
  /** Rotação em graus (positivo = horário). */
  readonly rotDeg: number;
}

export interface RideInput {
  /** Centro de cada letra, 0 a 1, ao longo da palavra. */
  readonly centers: readonly number[];
  /** Deslocamento de fase da onda (sincronizado com a posição da lente). 0 = desenho aprovado. */
  readonly phase: number;
  /** Tamanho da fonte em px (para converter 30 px em em). */
  readonly fontPx: number;
  /** Largura da palavra em px (para a inclinação). */
  readonly widthPx: number;
}

/** Palavra sobre a onda: deslocamento até 30 px e rotação até 3° por letra. */
export function letterRide({ centers, phase, fontPx, widthPx }: RideInput): LetterRide[] {
  const ampPx = MAX_DY_PX;
  const du = 0.01;
  return centers.map((c) => {
    const u = c + phase;
    const dyPx = clamp(ampPx * waveAt(u), -MAX_DY_PX, MAX_DY_PX);
    const slope = (ampPx * (waveAt(u + du) - waveAt(u - du))) / (2 * du * widthPx);
    const rot = clamp(-(Math.atan(slope) * 180) / Math.PI * 0.9, -MAX_ROT_DEG, MAX_ROT_DEG);
    return { dyEm: dyPx / fontPx, rotDeg: -rot };
  });
}

/**
 * Campo de ondas: n curvas com a forma da cúbica de 17:3 (controles a ±72 do eixo, em 1440 de largura),
 * em coordenadas de um quadro w de largura. `ys` = posição do eixo de cada curva; `amp` escala a amplitude.
 */
export function waveFieldPaths(w: number, ys: readonly number[], amp = 1): string[] {
  const f = (v: number) => Math.round(v * 100) / 100;
  const k = 72 * amp;
  return ys.map((y) => `M 0 ${f(y)} C ${f(w * 0.25)} ${f(y + k)} ${f(w * 0.75)} ${f(y - k)} ${f(w)} ${f(y)}`);
}
