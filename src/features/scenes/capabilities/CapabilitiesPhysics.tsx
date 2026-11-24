'use client';

import { useEffect, useRef } from 'react';
import { capabilityChips, capabilityWorld } from '@/data/capabilities';
import { useMotion } from '@/motion/motion-context';
import { DT, allAsleep, makeBody, settle, step, stepAngles, wakeAll, type Body } from './physics';

type Mode = 'd' | 'm';

/**
 * Liga a física às peças de Capabilities. O HTML nasce assentado; aqui as peças voltam ao quadro "em queda" (Figma 213:171),
 * caem quando a cena entra na tela e podem ser arrastadas e soltas. Um RAF só (gsap.ticker), passo fixo de 1/120 s,
 * escrita só de `transform` por peça e do atributo `data-set` (plano → sólido). Para quando tudo repousa.
 * Movimento reduzido: não liga nada (peças assentadas). `?cp=fall` congela o quadro "em queda" (capturas e QA).
 */
export function CapabilitiesPhysics({ sectionId }: { sectionId: string }) {
  const motion = useMotion();
  const motionRef = useRef(motion);
  useEffect(() => {
    motionRef.current = motion;
  });
  const { ready, reducedMotion } = motion;

  useEffect(() => {
    if (!ready || reducedMotion) return;
    const section = document.getElementById(sectionId);
    const stage = section?.querySelector<HTMLElement>(':scope > div');
    const els = section ? Array.from(section.querySelectorAll<HTMLElement>('[data-chip]')) : [];
    if (!section || !stage || els.length !== capabilityChips.length) return;

    const freezeFall = new URLSearchParams(window.location.search).get('cp') === 'fall';
    const mq = window.matchMedia('(max-width: 767px)');
    let mode: Mode = mq.matches ? 'm' : 'd';
    let world: (typeof capabilityWorld)[keyof typeof capabilityWorld] = capabilityWorld[mode === 'm' ? 'mobile' : 'desktop'];
    let bodies: Body[] = [];
    let k = 1;
    let acc = 0;
    let removeTick: (() => void) | null = null;
    let started = false;
    let disposed = false;
    const heldInfo = { i: -1, offX: 0, offY: 0, lastX: 0, lastY: 0, lastT: 0 };

    const fresh = (): Body[] =>
      capabilityChips.map((c) => {
        const l = c[mode];
        return makeBody({ id: c.id, cx: l.fall.cx, cy: l.fall.cy, w: l.w, h: l.h, angle: l.fall.r, rest: c.rest });
      });

    const setAttr = (el: HTMLElement, name: string, on: boolean) => {
      if (el.hasAttribute(name) !== on) {
        if (on) el.setAttribute(name, '');
        else el.removeAttribute(name);
      }
    };

    const write = () => {
      bodies.forEach((b, i) => {
        const el = els[i]!;
        el.style.transform = `translate3d(${((b.x - b.w / 2) * k).toFixed(2)}px, ${((b.y - b.h / 2) * k).toFixed(2)}px, 0) rotate(${b.angle.toFixed(2)}deg)`;
        setAttr(el, 'data-set', b.supported || b.asleep);
      });
    };

    const stop = () => {
      removeTick?.();
      removeTick = null;
    };
    const tick = (_t: number, deltaMs: number) => {
      if (disposed) return;
      acc += Math.min(deltaMs / 1000, 0.05);
      let n = 0;
      while (acc >= DT && n < 6) {
        step(bodies, world);
        stepAngles(bodies, DT);
        acc -= DT;
        n += 1;
      }
      if (n === 6) acc = 0;
      write();
      if (heldInfo.i < 0 && allAsleep(bodies)) stop();
    };
    const kick = () => {
      if (removeTick || disposed) return;
      acc = 0;
      removeTick = motionRef.current.onTick(tick);
    };

    const measure = () => {
      k = stage.clientWidth / world.stage.w;
    };

    const rebuild = (instant: boolean) => {
      stop();
      mode = mq.matches ? 'm' : 'd';
      world = capabilityWorld[mode === 'm' ? 'mobile' : 'desktop'];
      measure();
      bodies = fresh();
      if (instant) settle(bodies, world);
      write();
      if (instant) els.forEach((el) => setAttr(el, 'data-set', true));
    };

    // ---- arrastar e soltar
    const toDesign = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect();
      return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k };
    };
    const onDown = (e: PointerEvent) => {
      const el = (e.target as Element).closest<HTMLElement>('[data-chip]');
      const i = el ? els.indexOf(el) : -1;
      if (!el || i < 0 || heldInfo.i >= 0) return;
      const p = toDesign(e);
      const b = bodies[i]!;
      heldInfo.i = i;
      heldInfo.offX = p.x - b.x;
      heldInfo.offY = p.y - b.y;
      heldInfo.lastX = b.x;
      heldInfo.lastY = b.y;
      heldInfo.lastT = performance.now();
      b.held = true;
      b.vx = 0;
      b.vy = 0;
      wakeAll(bodies);
      el.setPointerCapture(e.pointerId);
      el.setAttribute('data-held', '');
      kick();
    };
    const onMove = (e: PointerEvent) => {
      if (heldInfo.i < 0) return;
      const b = bodies[heldInfo.i]!;
      const p = toDesign(e);
      const nx = Math.min(world.right - b.w / 2, Math.max(world.left + b.w / 2, p.x - heldInfo.offX));
      const ny = Math.min(world.floor - b.h / 2, Math.max(b.h / 2, p.y - heldInfo.offY));
      const now = performance.now();
      const dt = Math.max(1, now - heldInfo.lastT) / 1000;
      b.vx = b.vx * 0.5 + ((nx - heldInfo.lastX) / dt) * 0.5;
      b.vy = b.vy * 0.5 + ((ny - heldInfo.lastY) / dt) * 0.5;
      b.x = nx;
      b.y = ny;
      heldInfo.lastX = nx;
      heldInfo.lastY = ny;
      heldInfo.lastT = now;
      write();
    };
    const onUp = () => {
      if (heldInfo.i < 0) return;
      const b = bodies[heldInfo.i]!;
      const el = els[heldInfo.i]!;
      b.held = false;
      b.vx = Math.max(-2400, Math.min(2400, b.vx));
      b.vy = Math.max(-2400, Math.min(2400, b.vy));
      el.removeAttribute('data-held');
      heldInfo.i = -1;
      wakeAll(bodies);
      kick();
    };
    const onLostCapture = () => onUp();

    // ---- início: peças no quadro "em queda"; a queda começa quando a cena entra na tela
    rebuild(false);
    els.forEach((el) => setAttr(el, 'data-set', false));
    const io = new IntersectionObserver(
      (entries) => {
        if (started || freezeFall || !entries.some((en) => en.isIntersecting)) return;
        started = true;
        kick();
      },
      { threshold: 0.35 },
    );
    io.observe(stage);

    const ro = new ResizeObserver(() => {
      const before = k;
      measure();
      if (k !== before && removeTick === null && started) write();
    });
    ro.observe(stage);
    const onMq = () => rebuild(true);
    mq.addEventListener('change', onMq);
    section.addEventListener('pointerdown', onDown);
    section.addEventListener('pointermove', onMove);
    section.addEventListener('pointerup', onUp);
    section.addEventListener('pointercancel', onUp);
    section.addEventListener('lostpointercapture', onLostCapture);

    return () => {
      disposed = true;
      stop();
      io.disconnect();
      ro.disconnect();
      mq.removeEventListener('change', onMq);
      section.removeEventListener('pointerdown', onDown);
      section.removeEventListener('pointermove', onMove);
      section.removeEventListener('pointerup', onUp);
      section.removeEventListener('pointercancel', onUp);
      section.removeEventListener('lostpointercapture', onLostCapture);
      els.forEach((el) => {
        el.style.transform = '';
        el.removeAttribute('data-held');
        setAttr(el, 'data-set', true);
      });
    };
  }, [ready, reducedMotion, sectionId]);

  return null;
}
