/**
 * Progresso real do preloader: o que o navegador já terminou de carregar, sem número inventado.
 * Pesos: fontes 70 %, imagens 15 %, `load` da página 15 %. Sem imagens, o peso delas vai para as fontes.
 */
export interface LoadSnapshot {
  fonts: { done: number; total: number };
  images: { done: number; total: number };
  /** `document.readyState === 'complete'`. */
  loaded: boolean;
}

const W_FONTS = 0.7;
const W_IMAGES = 0.15;
const W_LOAD = 0.15;

const ratio = (done: number, total: number) => (total <= 0 ? 1 : Math.min(1, Math.max(0, done / total)));

/** 0..1. */
export function combineProgress(s: LoadSnapshot): number {
  const hasImages = s.images.total > 0;
  const fonts = ratio(s.fonts.done, s.fonts.total);
  const images = ratio(s.images.done, s.images.total);
  const wFonts = W_FONTS + (hasImages ? 0 : W_IMAGES);
  const wImages = hasImages ? W_IMAGES : 0;
  return Math.min(1, fonts * wFonts + images * wImages + (s.loaded ? W_LOAD : 0));
}

/**
 * Número mostrado: persegue o alvo com suavização e nunca anda mais rápido que `maxPerSecond` (o contador não
 * pula de 0 a 100 quando tudo já está em cache) nem volta atrás.
 */
export function stepShown(shown: number, target: number, dtSeconds: number, maxPerSecond = 1.6): number {
  if (target <= shown) return shown;
  const eased = shown + (target - shown) * (1 - Math.exp(-dtSeconds * 8));
  return Math.min(target, Math.min(eased, shown + maxPerSecond * dtSeconds));
}

/** `path()` de `clip-path` com furo circular (evenodd): tampa de W × H com um círculo vazado em (cx, cy). */
export function irisPath(w: number, h: number, cx: number, cy: number, r: number): string {
  const rr = Math.max(0.01, r);
  return `path(evenodd, "M0 0H${w}V${h}H0Z M${cx} ${cy - rr}A${rr} ${rr} 0 1 0 ${cx} ${cy + rr}A${rr} ${rr} 0 1 0 ${cx} ${cy - rr}Z")`;
}

/** Raio que cobre o retângulo inteiro a partir de (cx, cy), com folga. */
export function coverRadius(w: number, h: number, cx: number, cy: number): number {
  return Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) + 8;
}
