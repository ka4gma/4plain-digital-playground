'use client';

import { useEffect, useRef } from 'react';
import { atRest, stepSpring, type Spring, type SpringParams } from '@/features/lens/engine/spring';
import { useMotion } from '@/motion/motion-context';

/** Matriz H2, "CTA magnético": ponteiro a menos de 120 px, deslocamento ≤ 12 px, mola 300 / 28. */
const REACH = 120;
const MAX = 12;
const PULL = 0.2;
const SPRING: SpringParams = { mass: 1, stiffness: 300, damping: 28 };

/**
 * Atrai o CTA principal para o ponteiro. Só com ponteiro fino e movimento permitido (toque e reduced motion: desligado).
 * Escreve só `transform` no CTA; usa o gsap.ticker e para quando a mola repousa.
 */
export function CtaMagnet({ sectionId }: { sectionId: string }) {
  const motion = useMotion();
  const motionRef = useRef(motion);
  useEffect(() => {
    motionRef.current = motion;
  });
  const { ready, reducedMotion, pointer } = motion;

  useEffect(() => {
    if (!ready || reducedMotion || pointer !== 'fine') return;
    const section = document.getElementById(sectionId);
    const cta = section?.querySelector<HTMLElement>('[data-lens-layer="plain"] [data-cta]');
    if (!section || !cta) return;

    const sx: Spring = { x: 0, v: 0 };
    const sy: Spring = { x: 0, v: 0 };
    const target = { x: 0, y: 0 };
    let removeTick: (() => void) | null = null;
    let last = '';

    const tick = (_t: number, deltaMs: number) => {
      const dt = Math.min(deltaMs / 1000, 1 / 30);
      stepSpring(sx, target.x, SPRING, dt);
      stepSpring(sy, target.y, SPRING, dt);
      const v = atRest(sx, target.x) && atRest(sy, target.y) && target.x === 0 && target.y === 0 ? '' : `translate3d(${sx.x.toFixed(2)}px, ${sy.x.toFixed(2)}px, 0)`;
      if (v !== last) {
        last = v;
        cta.style.transform = v;
      }
      if (v === '' && removeTick) {
        removeTick();
        removeTick = null;
      }
    };
    const kick = () => {
      if (!removeTick) removeTick = motionRef.current.onTick(tick);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const r = cta.getBoundingClientRect();
      // o transform atual desloca o retângulo: o centro de repouso é o atual menos o deslocamento da mola
      const cx = r.left + r.width / 2 - sx.x;
      const cy = r.top + r.height / 2 - sy.x;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      // distância do ponteiro à borda do botão (0 dentro dele)
      const ex = Math.max(Math.abs(dx) - r.width / 2, 0);
      const ey = Math.max(Math.abs(dy) - r.height / 2, 0);
      const dist = Math.hypot(ex, ey);
      if (dist < REACH) {
        target.x = Math.max(-MAX, Math.min(MAX, dx * PULL));
        target.y = Math.max(-MAX, Math.min(MAX, dy * PULL));
        kick();
      } else if (target.x !== 0 || target.y !== 0) {
        target.x = 0;
        target.y = 0;
        kick();
      }
    };
    const onLeave = () => {
      target.x = 0;
      target.y = 0;
      kick();
    };
    section.addEventListener('pointermove', onMove, { passive: true });
    section.addEventListener('pointerleave', onLeave, { passive: true });

    return () => {
      section.removeEventListener('pointermove', onMove);
      section.removeEventListener('pointerleave', onLeave);
      removeTick?.();
      cta.style.transform = '';
    };
  }, [ready, reducedMotion, pointer, sectionId]);

  return null;
}
