'use client';

import { useEffect, useRef } from 'react';
import { useMotion, type ScrollTriggerApi } from '@/motion/motion-context';

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * Transição G4: o fundo lime (com a onda) sobe e "inverte a página" enquanto a seção entra (scrub de `top bottom` a `top top`, sem pin).
 * Só `transform` (e `opacity` em movimento reduzido: crossfade de 200 ms, como no Figma). Sem JS: o fundo já nasce no lugar.
 * `?cv=0..1` fixa o progresso (capturas e QA).
 */
export function ConnectionScrub({ sectionId }: { sectionId: string }) {
  const motion = useMotion();
  const motionRef = useRef(motion);
  useEffect(() => {
    motionRef.current = motion;
  });
  const { ready, reducedMotion } = motion;

  useEffect(() => {
    if (!ready) return;
    const section = document.getElementById(sectionId);
    const lime = section?.querySelector<HTMLElement>('[data-lime]');
    if (!section || !lime) return;
    const fixedParam = new URLSearchParams(window.location.search).get('cv');
    const fixed = fixedParam === null ? null : Math.min(1, Math.max(0, Number(fixedParam)));
    let st: ReturnType<ScrollTriggerApi['create']> | null = null;
    let io: IntersectionObserver | null = null;
    let disposed = false;
    let last = '';

    const apply = (p: number) => {
      const v = `translate3d(0, ${((1 - ease(p)) * 100).toFixed(2)}%, 0)`;
      if (v !== last) {
        last = v;
        lime.style.transform = v;
      }
    };

    if (reducedMotion) {
      // crossfade de 200 ms: o lime aparece por opacidade quando a seção chega
      lime.style.opacity = '0';
      lime.style.transition = 'opacity 200ms linear';
      io = new IntersectionObserver((e) => {
        if (e.some((x) => x.isIntersecting)) lime.style.opacity = '1';
      }, { threshold: 0.3 });
      io.observe(section);
    } else if (fixed !== null) {
      apply(fixed);
    } else {
      apply(0);
      void motionRef.current.loadScrollTrigger().then((ST) => {
        if (disposed) return;
        st = ST.create({
          trigger: section,
          start: 'top bottom',
          end: 'top top',
          onUpdate: (self) => apply(self.progress),
          onRefresh: (self) => apply(self.progress),
        });
        apply(st.progress);
      });
    }

    return () => {
      disposed = true;
      st?.kill();
      io?.disconnect();
      lime.style.transform = '';
      lime.style.opacity = '';
      lime.style.transition = '';
    };
  }, [ready, reducedMotion, sectionId]);

  return null;
}
