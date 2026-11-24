'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { gsap } from 'gsap';
import Lenis from 'lenis';
import { MotionContext, type MotionContextValue, type ScrollTriggerApi } from './motion-context';
import { getBreakpoint, QUERIES, type Breakpoint } from './media';

interface MotionState {
  ready: boolean;
  reducedMotion: boolean;
  pointer: 'fine' | 'coarse';
  breakpoint: Breakpoint;
  lenis: Lenis | null;
}

/** Estado inicial igual no servidor e no cliente (hidratação segura). */
const INITIAL: MotionState = { ready: false, reducedMotion: false, pointer: 'fine', breakpoint: 'desktop', lenis: null };

export function MotionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<MotionState>(INITIAL);
  // ScrollTrigger é carregado sob demanda: ele mantém um requestAnimationFrame próprio enquanto está
  // ativo (mesmo sem gatilhos), o que duplicaria o RAF. O Hero não o usa; a primeira cena que precisar chama loadScrollTrigger().
  const stRef = useRef<ScrollTriggerApi | null>(null);
  const bindRef = useRef<() => void>(() => undefined);

  useEffect(() => {
    const html = document.documentElement;
    const mqReduce = window.matchMedia(QUERIES.reducedMotion);
    const mqCoarse = window.matchMedia(QUERIES.coarsePointer);
    let lenis: Lenis | null = null;
    let tick: ((time: number) => void) | null = null;
    let cancelled = false;

    const destroyLenis = () => {
      if (tick) gsap.ticker.remove(tick);
      lenis?.destroy();
      lenis = null;
      tick = null;
    };

    const setupLenis = () => {
      destroyLenis();
      if (mqReduce.matches) return;
      try {
        const instance = new Lenis({ autoRaf: false, smoothWheel: true });
        tick = (time: number) => instance.raf(time * 1000);
        gsap.ticker.add(tick);
        gsap.ticker.lagSmoothing(0);
        lenis = instance;
        bindRef.current = () => {
          if (stRef.current && lenis === instance) instance.on('scroll', stRef.current.update);
        };
        bindRef.current();
      } catch (error) {
        console.error('Lenis indisponível; seguindo com rolagem nativa.', error);
        lenis = null;
      }
    };

    const publish = (ready: boolean) => {
      html.classList.toggle('motion-reduced', mqReduce.matches);
      setState({
        ready,
        reducedMotion: mqReduce.matches,
        pointer: mqCoarse.matches ? 'coarse' : 'fine',
        breakpoint: getBreakpoint(window.innerWidth),
        lenis,
      });
    };

    const onChange = () => {
      setupLenis();
      publish(true);
      stRef.current?.refresh();
    };

    const onResize = () => setState((s) => ({ ...s, breakpoint: getBreakpoint(window.innerWidth) }));

    void document.fonts.ready.then(() => {
      if (cancelled) return;
      setupLenis();
      html.classList.add('motion-ready');
      publish(true);
    });

    mqReduce.addEventListener('change', onChange);
    mqCoarse.addEventListener('change', onChange);
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      cancelled = true;
      mqReduce.removeEventListener('change', onChange);
      mqCoarse.removeEventListener('change', onChange);
      window.removeEventListener('resize', onResize);
      destroyLenis();
      stRef.current?.killAll();
      html.classList.remove('motion-ready', 'motion-reduced');
    };
  }, []);

  const loadScrollTrigger = useCallback(async () => {
    if (!stRef.current) {
      const { ScrollTrigger } = await import('gsap/ScrollTrigger');
      gsap.registerPlugin(ScrollTrigger);
      stRef.current = ScrollTrigger;
      bindRef.current();
    }
    return stRef.current;
  }, []);

  const value = useMemo<MotionContextValue>(
    () => ({
      ...state,
      scrollTo(target, opts) {
        const immediate = opts?.immediate ?? state.reducedMotion;
        if (state.lenis) {
          state.lenis.scrollTo(target, { immediate });
          return;
        }
        if (typeof target === 'number') {
          window.scrollTo({ top: target, behavior: immediate ? 'auto' : 'smooth' });
        } else {
          const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target;
          el?.scrollIntoView({ behavior: immediate ? 'auto' : 'smooth' });
        }
      },
      loadScrollTrigger,
      onTick(cb) {
        const wrapped = (time: number, deltaMs: number) => cb(time, deltaMs);
        gsap.ticker.add(wrapped);
        return () => gsap.ticker.remove(wrapped);
      },
    }),
    [state, loadScrollTrigger],
  );

  return <MotionContext.Provider value={value}>{children}</MotionContext.Provider>;
}
