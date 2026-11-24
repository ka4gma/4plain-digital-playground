import type { ContentSource } from './types';

/** M6 Capabilities (Figma 213:171 em queda, 213:198 assentado, PS/Chip 213:119, mobile 219:286). */
export interface Layout {
  readonly w: number;
  readonly h: number;
  /** Centro da peça no quadro "em queda" e rotação (graus). */
  readonly fall: { readonly cx: number; readonly cy: number; readonly r: number };
  /** Canto superior esquerdo e rotação no quadro "assentado" (desktop). No mobile é calculado pela simulação. */
  readonly settled?: { readonly x: number; readonly y: number; readonly r: number };
}

export interface CapabilityChip {
  readonly id: string;
  readonly label: string;
  /** Peça em lime quando assentada no desktop (Figma 213:198). */
  readonly accent: boolean;
  /** Ângulo de repouso (graus) usado também no mobile. */
  readonly rest: number;
  readonly d: Layout;
  readonly m: Layout;
  readonly source: ContentSource;
}

const chip = (id: string, label: string, accent: boolean, rest: number, d: Layout, m: Layout): CapabilityChip => ({ id, label, accent, rest, d, m, source: 'figma' });

export const capabilityChips: readonly CapabilityChip[] = [
  chip('direcao-de-arte', 'DIREÇÃO DE ARTE', false, -1, { w: 400, h: 82, fall: { cx: 272.5, cy: 312.5, r: -6 }, settled: { x: 63, y: 724, r: -1 } }, { w: 202, h: 43, fall: { cx: 117, cy: 341.5, r: -5 } }),
  chip('identidade-visual', 'IDENTIDADE VISUAL', true, 1.5, { w: 438, h: 82, fall: { cx: 360.5, cy: 444.5, r: 5 }, settled: { x: 474, y: 713, r: 1.5 } }, { w: 221, h: 43, fall: { cx: 250.5, cy: 378.5, r: 4 } }),
  chip('sites-e-landings', 'SITES E LANDINGS', false, -0.8, { w: 410, h: 82, fall: { cx: 766.5, cy: 263.5, r: 4 }, settled: { x: 921, y: 724, r: -0.8 } }, { w: 207, h: 43, fall: { cx: 133.5, cy: 429.5, r: 6 } }),
  chip('front-end', 'FRONT-END', false, 1.2, { w: 275, h: 82, fall: { cx: 826, cy: 462.5, r: -9 }, settled: { x: 104, y: 630, r: 1.2 } }, { w: 140, h: 43, fall: { cx: 265, cy: 491.5, r: -7 } }),
  chip('motion-design', 'MOTION DESIGN', true, -1, { w: 369, h: 82, fall: { cx: 1176, cy: 467.5, r: 7 }, settled: { x: 388, y: 636, r: -1 } }, { w: 187, h: 43, fall: { cx: 111.5, cy: 561.5, r: -3 } }),
  chip('conteudo-para-redes', 'CONTEÚDO PARA REDES', false, 0.8, { w: 520, h: 82, fall: { cx: 345.5, cy: 662.5, r: -4 }, settled: { x: 768, y: 629, r: 0.8 } }, { w: 260, h: 41, fall: { cx: 226, cy: 587.5, r: 5 } }),
  chip('estrategia-digital', 'ESTRATÉGIA DIGITAL', false, -1.5, { w: 453, h: 82, fall: { cx: 928, cy: 634.5, r: 6 }, settled: { x: 142, y: 548, r: -1.5 } }, { w: 229, h: 43, fall: { cx: 151.5, cy: 681.5, r: -4 } }),
  chip('hospedagem', 'HOSPEDAGEM', false, 1, { w: 330, h: 82, fall: { cx: 1189.5, cy: 332.5, r: -5 }, settled: { x: 607, y: 542, r: 1 } }, { w: 167, h: 43, fall: { cx: 293.5, cy: 704.5, r: 6 } }),
];

/** Mundo físico de cada quadro: chão (linha "chão" do desenho), paredes (margens) e gravidade, em px de design. */
export const capabilityWorld = {
  desktop: { floor: 806, left: 64, right: 1376, gravity: 2200, stage: { w: 1440, h: 900 } },
  mobile: { floor: 772, left: 20, right: 370, gravity: 2200, stage: { w: 390, h: 844 } },
} as const;

export const capabilitiesUi = {
  title: { text: 'CAPACIDADES', source: 'figma' },
  lead: { text: 'Peças soltas ficam planas. Quando se apoiam em uma estratégia, ganham peso.', source: 'figma' },
  hintMobile: { text: 'Arraste as peças. Elas caem e se apoiam.', source: 'figma' },
  listLabel: { text: 'Capacidades da 4plain', source: 'proposta' },
} as const;
