/**
 * Onda de fechamento do Hero (a da Connection, Figma 217:128, espelhada: aqui o lime fica em cima e o escuro embaixo).
 * Coordenadas em px de design (1440 de largura): a borda é uma soma de duas senoides lentas; a faixa lime-800 acompanha a borda com
 * espessura fixa. As duas formas (recorte do Hero e faixa) saem da mesma função, então nunca se separam. `t` em segundos: a onda anda.
 * Sem JS (ou com movimento reduzido) vale o `t = 0` renderizado no servidor.
 */
export const WAVE_H = 170;
export const WAVE_THICK = 32;
const STEPS = 48;
/** O lime do Hero desce até aqui (sob a faixa), para não abrir fresta entre o recorte e a faixa. */
const TUCK = 8;

export const edgeY = (x: number, t: number) => 78 + 17 * Math.sin(x * 0.0062 + t * 0.55 + 0.6) + 8 * Math.sin(x * 0.0141 - t * 0.4);

const px = (i: number) => `${((i / STEPS) * 100).toFixed(2)}%`;
const f = (n: number) => n.toFixed(1);

/** Recorte da seção do Hero: tudo acima da borda da onda. `--wu` = 1 px de design (definido em `.entrance`). */
export function heroClip(t: number): string {
  const pts: string[] = ['0 0', '100% 0'];
  for (let i = STEPS; i >= 0; i -= 1) {
    const y = edgeY((i / STEPS) * 1440, t) + TUCK;
    pts.push(`${px(i)} calc(100% - var(--wu) * ${f(WAVE_H - y)})`);
  }
  return `polygon(${pts.join(', ')})`;
}

/** Recorte da faixa (caixa de 170 px de design de altura, colada embaixo). */
export function ribbonClip(t: number): string {
  const top: string[] = [];
  const bottom: string[] = [];
  for (let i = 0; i <= STEPS; i += 1) {
    const y = edgeY((i / STEPS) * 1440, t);
    top.push(`${px(i)} calc(var(--wu) * ${f(y)})`);
    bottom.push(`${px(i)} calc(var(--wu) * ${f(y + WAVE_THICK)})`);
  }
  return `polygon(${[...top, ...bottom.reverse()].join(', ')})`;
}

/*
 * Onda do cabeçalho (todas as cenas): a mesma família da onda do Hero, em escala menor. A borda fica em torno da altura do cabeçalho
 * (`--hh`, em px de design) e a faixa lime-800 tem 12 px. As formas saem das mesmas funções do recorte, então não se separam.
 * Coordenadas em px de design; `--u` = 1 px de design (definido na cena).
 */
export const HEAD_THICK = 12;
const HEAD_TUCK = 6;
export const headEdge = (x: number, t: number) => 8 + 6 * Math.sin(x * 0.0062 + t * 0.55 + 0.6) + 3 * Math.sin(x * 0.0141 - t * 0.4);

/** Recorte da barra do cabeçalho: do topo até a borda da onda. */
export function headBarClip(t: number): string {
  const pts: string[] = ['0 0', '100% 0'];
  for (let i = STEPS; i >= 0; i -= 1) {
    const y = headEdge((i / STEPS) * 1440, t) + HEAD_TUCK;
    pts.push(`${px(i)} calc(var(--u) * (var(--hh) + ${f(y)}))`);
  }
  return `polygon(${pts.join(', ')})`;
}

/** Recorte da faixa lime-800 do cabeçalho (mesma caixa da barra). */
export function headRibbonClip(t: number): string {
  const top: string[] = [];
  const bottom: string[] = [];
  for (let i = 0; i <= STEPS; i += 1) {
    const y = headEdge((i / STEPS) * 1440, t);
    top.push(`${px(i)} calc(var(--u) * (var(--hh) + ${f(y)}))`);
    bottom.push(`${px(i)} calc(var(--u) * (var(--hh) + ${f(y + HEAD_THICK)}))`);
  }
  return `polygon(${[...top, ...bottom.reverse()].join(', ')})`;
}

/*
 * Ondas de tela cheia do preloader (coordenadas em % da tela). A curva é y(x) = frente + amp · sen(2π x / lambda + fase). `lambda` em fração da largura.
 * `riseClip`: visível ABAIXO da curva (a água sobe: f = 1 tudo escondido, f = 0 tudo visível). `dropClip`: visível ACIMA da curva (a tampa sai por cima:
 * g = 0 tudo visível, g = 1 nada). `bandClip`: faixa de espessura `thick` logo abaixo da curva (a crista lime-800).
 */
export interface ScreenWave {
  amp: number;
  lambda: number;
  thick: number;
  steps: number;
}
export const SCREEN_WAVE: ScreenWave = { amp: 0.05, lambda: 0.62, thick: 0.034, steps: 40 };

const wy = (w: ScreenWave, front: number, x: number, phase: number) => front + w.amp * Math.sin((2 * Math.PI * x) / w.lambda + phase);
const pct = (n: number) => `${(n * 100).toFixed(2)}%`;

/** Posição da frente (fração da altura) de cada função, para a crista e o recorte usarem a mesma curva. */
export const riseFront = (f: number, w: ScreenWave = SCREEN_WAVE) => -w.amp + f * (1 + 2 * w.amp);
export const dropFront = (g: number, w: ScreenWave = SCREEN_WAVE) => 1 + w.amp - g * (1 + 2 * w.amp + w.thick);

export function riseClip(f: number, phase: number, w: ScreenWave = SCREEN_WAVE): string {
  const front = riseFront(f, w);
  const pts: string[] = [];
  for (let i = 0; i <= w.steps; i += 1) pts.push(`${pct(i / w.steps)} ${pct(wy(w, front, i / w.steps, phase))}`);
  return `polygon(${pts.join(', ')}, 100% 130%, 0 130%)`;
}

export function dropClip(g: number, phase: number, w: ScreenWave = SCREEN_WAVE): string {
  const front = dropFront(g, w);
  const pts: string[] = [];
  for (let i = w.steps; i >= 0; i -= 1) pts.push(`${pct(i / w.steps)} ${pct(wy(w, front, i / w.steps, phase))}`);
  return `polygon(0 -30%, 100% -30%, ${pts.join(', ')})`;
}

/** Faixa logo abaixo da curva da frente dada (`front` = riseFront ou dropFront). */
export function bandClip(front: number, phase: number, w: ScreenWave = SCREEN_WAVE): string {
  const top: string[] = [];
  const bottom: string[] = [];
  for (let i = 0; i <= w.steps; i += 1) {
    const y = wy(w, front, i / w.steps, phase);
    top.push(`${pct(i / w.steps)} ${pct(y)}`);
    bottom.push(`${pct(i / w.steps)} ${pct(y + w.thick)}`);
  }
  return `polygon(${[...top, ...bottom.reverse()].join(', ')})`;
}
