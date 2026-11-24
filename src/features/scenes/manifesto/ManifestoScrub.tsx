'use client';

import { useEffect, useRef } from 'react';
import { useMotion, type ScrollTriggerApi } from '@/motion/motion-context';
import { litAmount, usefulProgress } from './progress';

/**
 * Liga a rolagem ao Manifesto: pin (sticky, via `data-scrub='on'`), palavras acesas por `--lit` e trilho por `--p`.
 * ScrollTrigger só fornece o progresso (carregado sob demanda, não duplica o RAF). Nada de estado React por quadro.
 * Sem JS ou com movimento reduzido: não liga nada e o texto fica todo aceso.
 */
export function ManifestoScrub({ sectionId }: { sectionId: string }) {
  const motion = useMotion();
  const motionRef = useRef(motion);
  useEffect(() => {
    motionRef.current = motion;
  });
  const { ready, reducedMotion } = motion;

  useEffect(() => {
    if (!ready || reducedMotion) return;
    const section = document.getElementById(sectionId);
    if (!section) return;
    const words = Array.from(section.querySelectorAll<HTMLElement>('[data-lens-layer="plain"] [data-w]'));
    if (!words.length) return;
    const params = new URLSearchParams(window.location.search);
    // ?mp=0.55 fixa o progresso (capturas e QA); sem isso, segue a rolagem
    const fixed = params.get('mp');

    let st: ReturnType<ScrollTriggerApi['create']> | null = null;
    let disposed = false;
    const last = new Array<number>(words.length).fill(-1);

    const apply = (scroll: number) => {
      const p = usefulProgress(scroll);
      words.forEach((el, i) => {
        const v = Math.round(litAmount(p, i, words.length) * 100) / 100;
        if (v === last[i]) return;
        last[i] = v;
        el.style.setProperty('--lit', String(v));
      });
      section.style.setProperty('--p', p.toFixed(4));
    };

    section.dataset.scrub = 'on';
    apply(fixed !== null ? Number(fixed) * (1 - 0.1) : 0);

    if (fixed === null) {
      void motionRef.current.loadScrollTrigger().then((ST) => {
        if (disposed) return;
        st = ST.create({
          trigger: section,
          start: 'top top',
          end: 'bottom bottom',
          onUpdate: (self) => apply(self.progress),
          onRefresh: (self) => apply(self.progress),
        });
        apply(st.progress);
      });
    }

    return () => {
      disposed = true;
      st?.kill();
      delete section.dataset.scrub;
      section.style.removeProperty('--p');
      for (const el of words) el.style.removeProperty('--lit');
    };
  }, [ready, reducedMotion, sectionId]);

  return null;
}
