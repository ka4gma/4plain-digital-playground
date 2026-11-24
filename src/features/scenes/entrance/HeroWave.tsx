'use client';

import { useEffect, useRef } from 'react';
import { useMotion } from '@/motion/motion-context';
import { heroClip, ribbonClip } from './wave-shape';
import styles from './hero.module.css';

/**
 * Faixa lime-800 da onda que fecha o Hero e animação da onda: a cada ~40 ms reescreve o `clip-path` da seção do Hero e da faixa
 * (mesma função, `wave-shape.ts`). Só `clip-path` anima. Roda no gsap.ticker (único RAF do app), só com o Hero à vista; movimento reduzido
 * e `?capture` ficam no quadro do servidor. Decorativa (`aria-hidden`).
 */
export function HeroWave() {
  const ribbonRef = useRef<HTMLDivElement>(null);
  const motion = useMotion();
  const { ready, reducedMotion } = motion;
  const onTick = motion.onTick;

  useEffect(() => {
    if (!ready || reducedMotion) return;
    if (new URLSearchParams(window.location.search).get('capture') !== null) return;
    const ribbon = ribbonRef.current;
    const hero = document.getElementById('topo');
    if (!ribbon || !hero) return;
    const start = performance.now();
    let last = -1e9;
    let inView = true;
    const io = new IntersectionObserver((entries) => {
      inView = entries.some((e) => e.isIntersecting);
    });
    io.observe(ribbon);
    const off = onTick(() => {
      if (!inView || document.hidden) return;
      const now = performance.now();
      if (now - last < 40) return;
      last = now;
      const t = (now - start) / 1000;
      hero.style.clipPath = heroClip(t);
      ribbon.style.clipPath = ribbonClip(t);
    });
    return () => {
      off();
      io.disconnect();
    };
  }, [ready, reducedMotion, onTick]);

  return <div ref={ribbonRef} className={styles.ribbon} style={{ clipPath: ribbonClip(0) }} aria-hidden="true" />;
}
