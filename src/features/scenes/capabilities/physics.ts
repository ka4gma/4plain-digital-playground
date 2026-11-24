/**
 * Física mínima das peças de Capabilities (M6). Decisão do spike: DOM + motor próprio (retângulos alinhados aos eixos,
 * gravidade, chão, paredes, empilhamento) em vez de uma biblioteca: o docs/04 não lista nenhuma, o caso é só empilhar
 * 8 retângulos e o motor cabe em ~150 linhas, é determinístico (passo fixo) e roda igual no servidor (layout assentado do SSR).
 * A rotação é só visual (volta ao ângulo de repouso quando a peça se apoia); a colisão usa o retângulo sem rotação.
 * Coordenadas em px de design; (x, y) é o CENTRO do corpo.
 */
export interface Body {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  /** Ângulo visual (graus) e velocidade angular enquanto cai. */
  angle: number;
  av: number;
  /** Ângulo de repouso (graus). */
  rest: number;
  held: boolean;
  asleep: boolean;
  /** Segundos seguidos apoiado e segundos seguidos quase parado. */
  contact: number;
  still: number;
  /** Apoiada (no chão ou sobre outra peça) há tempo suficiente para "ganhar peso". */
  supported: boolean;
}

export interface World {
  floor: number;
  left: number;
  right: number;
  gravity: number;
}

export const DT = 1 / 120;
const E = 0.25;
const BOUNCE_MIN = 60;
const SUPPORT_AFTER = 0.1;
const SLEEP_AFTER = 0.35;
const SLEEP_SPEED = 12;

export function makeBody(p: { id: string; cx: number; cy: number; w: number; h: number; angle: number; rest: number }): Body {
  return {
    id: p.id,
    x: p.cx,
    y: p.cy,
    w: p.w,
    h: p.h,
    vx: 0,
    vy: 0,
    angle: p.angle,
    av: p.angle >= 0 ? 24 : -24,
    rest: p.rest,
    held: false,
    asleep: false,
    contact: 0,
    still: 0,
    supported: false,
  };
}

/** Um passo fixo da simulação (use DT). */
export function step(bodies: Body[], world: World, dt: number = DT): void {
  const support = new Set<string>();

  for (const b of bodies) {
    if (b.held || b.asleep) continue;
    b.vy += world.gravity * dt;
    b.vx *= 1 - 0.6 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    const half = b.w / 2;
    if (b.x - half < world.left) {
      b.x = world.left + half;
      b.vx = Math.abs(b.vx) * E;
    } else if (b.x + half > world.right) {
      b.x = world.right - half;
      b.vx = -Math.abs(b.vx) * E;
    }
  }

  for (let pass = 0; pass < 6; pass += 1) {
    for (const b of bodies) {
      if (b.held || b.asleep) continue;
      const over = b.y + b.h / 2 - world.floor;
      if (over > 0) {
        b.y -= over;
        if (b.vy > 0) b.vy = b.vy > BOUNCE_MIN ? -b.vy * E : 0;
        b.vx *= 0.9;
        support.add(b.id);
      }
    }
    for (let i = 0; i < bodies.length; i += 1) {
      for (let j = i + 1; j < bodies.length; j += 1) {
        const a = bodies[i]!;
        const c = bodies[j]!;
        if (a.held || c.held) continue;
        if (a.asleep && c.asleep) continue;
        const dx = a.x - c.x;
        const dy = a.y - c.y;
        const px = (a.w + c.w) / 2 - Math.abs(dx);
        const py = (a.h + c.h) / 2 - Math.abs(dy);
        if (px <= 0 || py <= 0) continue;
        if (py <= px) {
          const up = dy < 0 ? a : c;
          const low = dy < 0 ? c : a;
          const grounded = low.asleep || low.y + low.h / 2 >= world.floor - 0.5;
          if (grounded) {
            up.y -= py;
            if (low.asleep && up.vy > 200) low.asleep = false;
          } else {
            up.y -= py / 2;
            low.y += py / 2;
          }
          const rel = up.vy - low.vy;
          if (rel > 0) {
            const nv = rel > BOUNCE_MIN ? rel * E : 0;
            const mid = grounded ? 0 : (up.vy + low.vy) / 2;
            up.vy = mid - nv / 2;
            if (!grounded) low.vy = mid + nv / 2;
          }
          up.vx *= 0.92;
          support.add(up.id);
        } else {
          const l = dx < 0 ? a : c;
          const r = dx < 0 ? c : a;
          if (l.asleep) r.x += px;
          else if (r.asleep) l.x -= px;
          else {
            l.x -= px / 2;
            r.x += px / 2;
          }
          const rel = l.vx - r.vx;
          if (rel > 0) {
            const mid = (l.vx + r.vx) / 2;
            l.vx = mid - (rel * E) / 2;
            r.vx = mid + (rel * E) / 2;
          }
        }
      }
    }
  }

  // garantia final: nenhuma peça termina o passo abaixo do chão
  for (const b of bodies) {
    if (!b.held && b.y + b.h / 2 > world.floor) b.y = world.floor - b.h / 2;
  }

  for (const b of bodies) {
    if (b.held) {
      b.contact = 0;
      b.still = 0;
      b.supported = false;
      continue;
    }
    if (b.asleep) continue;
    const speed = Math.hypot(b.vx, b.vy);
    b.contact = support.has(b.id) ? b.contact + dt : 0;
    b.supported = b.contact >= SUPPORT_AFTER;
    b.still = support.has(b.id) && speed < SLEEP_SPEED ? b.still + dt : 0;
    if (b.still >= SLEEP_AFTER) {
      b.asleep = true;
      b.vx = 0;
      b.vy = 0;
      b.supported = true;
    }
  }
}

/** Ângulo visual: gira enquanto cai e volta ao ângulo de repouso quando apoiada. */
export function stepAngles(bodies: Body[], dt: number): void {
  for (const b of bodies) {
    if (b.held) {
      b.angle += (0 - b.angle) * (1 - Math.exp(-8 * dt));
    } else if (b.supported || b.asleep) {
      b.angle += (b.rest - b.angle) * (1 - Math.exp(-10 * dt));
    } else {
      b.angle += b.av * dt;
      b.av *= 1 - 0.4 * dt;
    }
  }
}

export const allAsleep = (bodies: Body[]) => bodies.every((b) => b.asleep && !b.held);

export function wakeAll(bodies: Body[]): void {
  for (const b of bodies) {
    if (b.held) continue;
    b.asleep = false;
    b.still = 0;
  }
}

/** Roda a simulação até o repouso (ou `maxSeconds`) e devolve os corpos. Determinístico. */
export function settle(bodies: Body[], world: World, maxSeconds = 12): Body[] {
  const n = Math.ceil(maxSeconds / DT);
  for (let i = 0; i < n && !allAsleep(bodies); i += 1) {
    step(bodies, world);
    stepAngles(bodies, DT);
  }
  for (const b of bodies) b.angle = b.rest;
  return bodies;
}
