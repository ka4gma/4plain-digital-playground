'use client';

import { createContext, useContext } from 'react';
import type Lenis from 'lenis';
import type { Breakpoint } from './media';

export type ScrollTriggerApi = typeof import('gsap/ScrollTrigger').ScrollTrigger;

export interface MotionContextValue {
  /** Fontes carregadas e (se permitido) Lenis criado. */
  readonly ready: boolean;
  readonly reducedMotion: boolean;
  readonly pointer: 'fine' | 'coarse';
  readonly breakpoint: Breakpoint;
  /** `null` em reduced motion ou se a criação falhar: rolagem nativa. */
  readonly lenis: Lenis | null;
  scrollTo(target: string | HTMLElement | number, opts?: { immediate?: boolean }): void;
  /** Carrega e registra o ScrollTrigger (uma vez) e o liga ao Lenis. Só cenas que o usam chamam. */
  loadScrollTrigger(): Promise<ScrollTriggerApi>;
  /** Pendura um callback no gsap.ticker (único RAF do app). Devolve a função de remoção. */
  onTick(cb: (timeSeconds: number, deltaMs: number) => void): () => void;
}

export const MotionContext = createContext<MotionContextValue | null>(null);

export function useMotion(): MotionContextValue {
  const ctx = useContext(MotionContext);
  if (!ctx) throw new Error('useMotion precisa estar dentro de <MotionProvider>.');
  return ctx;
}
