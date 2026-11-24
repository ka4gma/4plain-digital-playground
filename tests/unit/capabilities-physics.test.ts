import { describe, expect, it } from 'vitest';
import { capabilityChips, capabilityWorld, capabilitiesUi } from '@/data/capabilities';
import { DT, allAsleep, makeBody, settle, step, stepAngles, wakeAll, type Body } from '@/features/scenes/capabilities/physics';

const bodies = (mode: 'd' | 'm'): Body[] =>
  capabilityChips.map((c) => {
    const l = c[mode];
    return makeBody({ id: c.id, cx: l.fall.cx, cy: l.fall.cy, w: l.w, h: l.h, angle: l.fall.r, rest: c.rest });
  });

const overlap = (a: Body, b: Body) => Math.min((a.w + b.w) / 2 - Math.abs(a.x - b.x), (a.h + b.h) / 2 - Math.abs(a.y - b.y));

describe.each([
  ['desktop', 'd', capabilityWorld.desktop],
  ['mobile', 'm', capabilityWorld.mobile],
] as const)('física de Capabilities (%s)', (_name, mode, world) => {
  it('todas as peças chegam ao repouso em menos de 8 s', () => {
    const bs = bodies(mode);
    let t = 0;
    while (!allAsleep(bs) && t < 8) {
      step(bs, world);
      stepAngles(bs, DT);
      t += DT;
    }
    expect(allAsleep(bs)).toBe(true);
    expect(t).toBeLessThan(8);
  });

  it('em repouso: dentro das paredes, sobre o chão, sem sobreposição relevante e todas apoiadas', () => {
    const bs = settle(bodies(mode), world);
    for (const b of bs) {
      expect(b.x - b.w / 2).toBeGreaterThanOrEqual(world.left - 0.01);
      expect(b.x + b.w / 2).toBeLessThanOrEqual(world.right + 0.01);
      expect(b.y + b.h / 2).toBeLessThanOrEqual(world.floor + 0.01);
      expect(b.supported).toBe(true);
      expect(b.angle).toBeCloseTo(b.rest, 5);
    }
    for (let i = 0; i < bs.length; i += 1) for (let j = i + 1; j < bs.length; j += 1) expect(overlap(bs[i]!, bs[j]!)).toBeLessThan(2);
    // pelo menos uma peça encosta no chão
    expect(bs.some((b) => Math.abs(b.y + b.h / 2 - world.floor) < 0.5)).toBe(true);
  });

  it('é determinística: duas rodadas dão o mesmo layout', () => {
    const a = settle(bodies(mode), world).map((b) => [b.x.toFixed(3), b.y.toFixed(3)]);
    const b = settle(bodies(mode), world).map((x) => [x.x.toFixed(3), x.y.toFixed(3)]);
    expect(a).toEqual(b);
  });

  it('soltar uma peça de cima volta a empilhar e a repousar', () => {
    const bs = settle(bodies(mode), world);
    const top = bs.reduce((m, b) => (b.y < m.y ? b : m));
    top.x = (world.left + world.right) / 2;
    top.y = world.floor - 400;
    wakeAll(bs);
    for (let i = 0; i < 12 / DT && !allAsleep(bs); i += 1) {
      step(bs, world);
      stepAngles(bs, DT);
    }
    expect(allAsleep(bs)).toBe(true);
    expect(top.y + top.h / 2).toBeLessThanOrEqual(world.floor + 0.01);
  });
});

describe('dados de Capabilities', () => {
  it('8 peças, 2 em destaque (Identidade visual e Motion design) e source em todas', () => {
    expect(capabilityChips.length).toBe(8);
    expect(capabilityChips.filter((c) => c.accent).map((c) => c.id)).toEqual(['identidade-visual', 'motion-design']);
    expect(capabilityChips.every((c) => c.source === 'figma')).toBe(true);
    expect(capabilitiesUi.lead.text).toContain('ganham peso');
  });

  it('o layout assentado do desktop (Figma) cabe no chão e nas paredes', () => {
    for (const c of capabilityChips) {
      const s = c.d.settled!;
      expect(s.x).toBeGreaterThanOrEqual(capabilityWorld.desktop.left - 2);
      expect(s.x + c.d.w).toBeLessThanOrEqual(capabilityWorld.desktop.right + 2);
      expect(s.y + c.d.h).toBeLessThanOrEqual(capabilityWorld.desktop.floor + 1);
    }
  });
});
