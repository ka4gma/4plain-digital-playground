const round = (v: number) => Math.round(v * 10) / 10;

/** Recorte da lente em coordenadas locais da camada. Elipse quando há squash. */
export function lensClip(x: number, y: number, rx: number, ry: number): string {
  if (Math.abs(rx - ry) < 0.05) return `circle(${round(rx)}px at ${round(x)}px ${round(y)}px)`;
  return `ellipse(${round(rx)}px ${round(ry)}px at ${round(x)}px ${round(y)}px)`;
}

/** Distância do ponto ao canto mais distante de uma caixa w × h: raio que cobre a camada inteira. */
export function coverRadius(x: number, y: number, w: number, h: number): number {
  return Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
}

/**
 * Squash por velocidade: alonga ao longo do eixo dominante de movimento, até `max` (0,06).
 * Devolve fatores de escala para rx e ry (volume aproximadamente constante).
 */
export function squashFactors(vx: number, vy: number, vmax: number, max: number): { sx: number; sy: number } {
  const ax = Math.min(Math.abs(vx) / vmax, 1);
  const ay = Math.min(Math.abs(vy) / vmax, 1);
  const stretch = Math.max(-max, Math.min(max, (ax - ay) * max));
  return { sx: 1 + stretch, sy: 1 - stretch };
}

export interface Rect {
  readonly l: number;
  readonly t: number;
  readonly r: number;
  readonly b: number;
}

/**
 * A elipse da lente (centro x,y; raios rx,ry) toca o retângulo? `slack` > 1 dá histerese
 * (para quem já está dentro): a borda efetiva cresce nessa razão (1,06 = 6 %).
 */
export function ellipseHitsRect(x: number, y: number, rx: number, ry: number, rect: Rect, slack = 1): boolean {
  if (rx <= 0 || ry <= 0 || rect.r <= rect.l) return false;
  const dx = (Math.max(rect.l, Math.min(x, rect.r)) - x) / rx;
  const dy = (Math.max(rect.t, Math.min(y, rect.b)) - y) / ry;
  return dx * dx + dy * dy < slack;
}
