import type { SceneId } from '@/data/types';

/** Camada em que um conteúdo é renderizado. `revealed` é decorativa, aria-hidden e inert. */
export type LensMode = 'plain' | 'revealed';

export interface RevealScopeProps {
  scene: SceneId;
  /**
   * Chamada duas vezes, uma por camada. IDs, âncoras e elementos interativos só podem existir em `plain`.
   */
  render: (mode: LensMode) => React.ReactNode;
  className?: string | undefined;
  /** Diâmetro da lente (desktop, px de design) nesta cena; sem valor usa os tokens. Em toque vale a lupa (lens-rest-m). */
  lensD?: number | undefined;
  /** Diâmetro da lente sobre alvos (data-lens-target), quando diferente do de repouso (ex.: encolhe sobre as linhas de Works). */
  lensHoverD?: number | undefined;
  /** Sobreposição da lente (cursor, anel, foco). */
  children?: React.ReactNode;
}
