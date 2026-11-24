/**
 * Manifesto: progresso da rolagem → palavras acesas.
 * A palavra i (0-based) acende ao longo de [i/N, (i+1)/N] do progresso útil, de modo que
 * progresso k/N tem exatamente k palavras acesas: 3/25 = 12 % (TODO NEGÓCIO TEM), 14/25 ≈ 55 % (até DISTÂNCIA).
 */

/** Parte final do percurso em que o texto fica todo aceso antes de o pin soltar. */
export const HOLD_END = 0.1;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Progresso do scroll (0..1) → progresso útil (0..1), com um pequeno repouso no fim. */
export function usefulProgress(scroll: number): number {
  return clamp01(scroll / (1 - HOLD_END));
}

/** Quanto a palavra `index` está acesa (0..1), de um total de `count`. */
export function litAmount(progress: number, index: number, count: number): number {
  if (count <= 0) return 0;
  return clamp01(progress * count - index);
}

/** Quantas palavras estão totalmente acesas. */
export function litCount(progress: number, count: number): number {
  return Math.min(count, Math.floor(clamp01(progress) * count + 1e-9));
}

export interface ManifestoWord {
  text: string;
  emphasis: boolean;
}

export function splitWords(text: string, emphasis: readonly string[]): ManifestoWord[] {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => ({ text: w, emphasis: emphasis.includes(w) }));
}
