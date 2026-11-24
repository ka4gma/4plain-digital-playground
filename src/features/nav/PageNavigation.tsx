'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { coverRadius, irisPath } from '@/features/preloader/progress';
import { useMotion } from '@/motion/motion-context';

/** Seções que o scroll spy reconhece → valor de `html[data-spy]` (vazio = nenhum link ativo). */
const SPY: Record<string, string> = { topo: '', manifesto: '', trabalhos: 'trabalhos', processo: 'processo', 'processo-mapa': 'processo', capacidades: 'capacidades', contato: 'contato' };
const COVER_S = 0.45;
const OPEN_S = 0.65;

/**
 * Navegação da página (matriz H2: "Navegação ativa" e "Navegar por âncora", G2 do Figma):
 * - scroll spy: `html[data-spy]` recebe a seção sob o meio da tela; o sublinhado dos links acende por scaleX (CSS);
 * - âncora a até 1 viewport: rolagem suave do Lenis; mais longe: íris (um disco lime cresce do link e cobre, a página salta e um furo abre).
 * Movimento reduzido: salto direto. Sem JS: âncora nativa. Foco vai para a seção de destino.
 */
export function PageNavigation() {
  const motion = useMotion();
  const motionRef = useRef(motion);
  useEffect(() => {
    motionRef.current = motion;
  });
  const { ready, reducedMotion } = motion;

  useEffect(() => {
    if (!ready) return;
    const html = document.documentElement;

    // ---- scroll spy
    const inView = new Set<string>();
    const order = Object.keys(SPY);
    const apply = () => {
      const last = [...order].reverse().find((id) => inView.has(id));
      const v = last ? SPY[last]! : '';
      if (html.dataset.spy !== v) html.dataset.spy = v;
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) inView.add(e.target.id);
          else inView.delete(e.target.id);
        }
        apply();
      },
      { rootMargin: '-50% 0px -50% 0px', threshold: 0 },
    );
    for (const id of order) {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    }

    // ---- âncoras
    let overlay: HTMLElement | null = null;
    let tl: gsap.core.Timeline | null = null;
    let busy = false;

    const arrive = (target: HTMLElement, id: string) => {
      if (window.location.hash !== `#${id}`) window.history.pushState(null, '', `#${id}`);
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    };

    const iris = (target: HTMLElement, id: string, cx: number, cy: number) => {
      busy = true;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const R = coverRadius(w, h, cx, cy);
      const o = document.createElement('div');
      o.setAttribute('aria-hidden', 'true');
      o.style.cssText = 'position:fixed;inset:0;z-index:90;pointer-events:none;background:var(--lime-500)';
      o.style.clipPath = `circle(0px at ${cx}px ${cy}px)`;
      document.body.appendChild(o);
      overlay = o;
      motionRef.current.lenis?.stop();
      const st = { r: 0 };
      tl = gsap.timeline({
        onComplete: () => {
          o.remove();
          overlay = null;
          motionRef.current.lenis?.start();
          busy = false;
          arrive(target, id);
        },
      });
      tl.to(st, {
        r: R,
        duration: COVER_S,
        ease: 'power3.inOut',
        onUpdate: () => {
          o.style.clipPath = `circle(${st.r.toFixed(1)}px at ${cx}px ${cy}px)`;
        },
      });
      tl.add(() => {
        // o Lenis parado ignora scrollTo: acorda, salta e para de novo até o fim da abertura
        motionRef.current.lenis?.start();
        motionRef.current.scrollTo(target, { immediate: true });
        motionRef.current.lenis?.stop();
        st.r = 0;
        o.style.clipPath = irisPath(w, h, w / 2, h / 2, 0);
      });
      const full = coverRadius(w, h, w / 2, h / 2);
      tl.to(st, {
        r: full,
        duration: OPEN_S,
        ease: 'power3.inOut',
        onUpdate: () => {
          o.style.clipPath = irisPath(w, h, w / 2, h / 2, st.r);
        },
      });
    };

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href^="#"]') : null;
      const id = a?.getAttribute('href')?.slice(1);
      if (!a || !id || id === 'conteudo' || id.startsWith('obra-')) return;
      const target = document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      a.closest('details')?.removeAttribute('open');
      if (busy) return;
      const dist = Math.abs(target.getBoundingClientRect().top);
      if (reducedMotion || dist < 4) {
        motionRef.current.scrollTo(target, { immediate: true });
        arrive(target, id);
        return;
      }
      if (dist <= window.innerHeight) {
        motionRef.current.scrollTo(target);
        window.setTimeout(() => arrive(target, id), 700);
        return;
      }
      const r = a.getBoundingClientRect();
      iris(target, id, r.left + r.width / 2, r.top + r.height / 2);
    };
    document.addEventListener('click', onClick);

    return () => {
      document.removeEventListener('click', onClick);
      io.disconnect();
      tl?.kill();
      overlay?.remove();
      if (busy) motionRef.current.lenis?.start();
      delete html.dataset.spy;
    };
  }, [ready, reducedMotion]);

  return null;
}
