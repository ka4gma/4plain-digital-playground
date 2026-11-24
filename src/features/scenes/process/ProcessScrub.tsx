'use client';

import { useEffect, useRef } from 'react';
import { stepFromProgress } from '@/data/process';
import { useMotion, type ScrollTriggerApi } from '@/motion/motion-context';

/**
 * Liga a rolagem ao Process: pin (sticky, via `data-scrub='on'`) e a etapa atual em `data-step` (1..4) no <section>.
 * ScrollTrigger só fornece o progresso (carregado sob demanda); a troca de quadro é CSS (opacidade).
 * Sem JS ou com movimento reduzido: não liga nada e os 4 quadros ficam empilhados.
 * `?ps=N` fixa a etapa (capturas e QA).
 */
export function ProcessScrub({ sectionId }: { sectionId: string }) {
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
    const fixed = Number(new URLSearchParams(window.location.search).get('ps'));

    let st: ReturnType<ScrollTriggerApi['create']> | null = null;
    let disposed = false;
    const setStep = (n: number) => {
      if (section.dataset.step !== String(n)) section.dataset.step = String(n);
    };

    section.dataset.scrub = 'on';
    setStep(fixed >= 1 && fixed <= 4 ? fixed : 1);

    if (!(fixed >= 1 && fixed <= 4)) {
      void motionRef.current.loadScrollTrigger().then((ST) => {
        if (disposed) return;
        st = ST.create({
          trigger: section,
          start: 'top top',
          end: 'bottom bottom',
          onUpdate: (self) => setStep(stepFromProgress(self.progress)),
          onRefresh: (self) => setStep(stepFromProgress(self.progress)),
        });
        setStep(stepFromProgress(st.progress));
      });
    }

    return () => {
      disposed = true;
      st?.kill();
      delete section.dataset.scrub;
      delete section.dataset.step;
    };
  }, [ready, reducedMotion, sectionId]);

  return null;
}
