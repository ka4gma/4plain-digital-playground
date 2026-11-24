'use client';

import { useEffect } from 'react';
import { useMotion } from '@/motion/motion-context';
import { headBarClip, headRibbonClip } from '@/features/scenes/entrance/wave-shape';

/**
 * Anima a onda de baixo de todos os cabeçalhos (`[data-hwave]` em SiteNav): a cada ~40 ms reescreve o `clip-path` da barra e da faixa, só dos
 * cabeçalhos à vista, com as mesmas funções do servidor (`wave-shape.ts`). Um ticker para todos. Movimento reduzido e `?capture`: quadro 0.
 */
export function HeaderWaves() {
  const { ready, reducedMotion, onTick } = useMotion();

  useEffect(() => {
    if (!ready || reducedMotion) return;
    const q = new URLSearchParams(window.location.search);
    if (q.get('capture') !== null || q.get('hw') === '0') return;
    const els = Array.from(document.querySelectorAll<HTMLElement>('[data-hwave]'));
    if (els.length === 0) return;
    const seen = new Set<HTMLElement>(els);
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) seen.add(e.target as HTMLElement);
        else seen.delete(e.target as HTMLElement);
      }
    });
    for (const el of els) io.observe(el);
    const start = performance.now();
    let last = -1e9;
    const off = onTick(() => {
      if (document.hidden || seen.size === 0) return;
      const now = performance.now();
      if (now - last < 40) return;
      last = now;
      const t = (now - start) / 1000;
      const bar = headBarClip(t);
      const ribbon = headRibbonClip(t);
      for (const el of seen) el.style.clipPath = el.dataset.hwave === 'bar' ? bar : ribbon;
    });
    return () => {
      off();
      io.disconnect();
    };
  }, [ready, reducedMotion, onTick]);

  return null;
}
