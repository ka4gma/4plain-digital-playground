export type Breakpoint = 'mobile' | 'tablet' | 'desktop' | 'wide';

/** Faixas aprovadas em docs/03-MOTION.md §7. */
export function getBreakpoint(width: number): Breakpoint {
  if (width <= 767) return 'mobile';
  if (width <= 1023) return 'tablet';
  if (width <= 1439) return 'desktop';
  return 'wide';
}

export const QUERIES = {
  reducedMotion: '(prefers-reduced-motion: reduce)',
  coarsePointer: '(pointer: coarse)',
} as const;
