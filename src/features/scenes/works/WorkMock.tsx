import type { LensMode } from '@/features/lens/types';
import type { WorkSlug } from '@/data/works';
import { withBase } from '@/data/site';
import styles from './mocks.module.css';

/**
 * Páginas reais dos 4 estudos (imagens exportadas do Figma, otimizadas em public/works; origem e direitos em assets-src/SOURCES.md),
 * mostradas em loop (passeio de câmera por trechos da página; a Bio rola inteira). Plano = página apagada; revelado = cores (a lente).
 * Só a camada plana tem texto alternativo; a revelada é cópia visual (`aria-hidden` no escopo).
 */
export type MockKind = 'site' | 'phone';

interface MockProps {
  slug: WorkSlug;
  mode: LensMode;
  /** `phone` só existe no Personal Trainer (página mobile sobreposta). */
  kind?: MockKind;
  className?: string | undefined;
}

interface Shot {
  readonly src: string;
  readonly w: number;
  readonly h: number;
  readonly alt: string;
}

export const SHOTS: Record<WorkSlug | 'personal-trainer-mobile', Shot> = {
  'metodo-eixo': { src: '/works/metodo-eixo.webp', w: 1536, h: 1024, alt: 'Landing page do Método Eixo em notebook e celular' },
  'bicho-de-casa': { src: '/works/bicho-de-casa.webp', w: 1600, h: 700, alt: 'Hero do site do Bicho de Casa, com um gato e um cachorro' },
  'personal-trainer': { src: '/works/personal-trainer.webp', w: 1440, h: 900, alt: 'Hero da landing page do personal trainer Caio Brandão' },
  'personal-trainer-mobile': { src: '/works/personal-trainer-mobile.webp', w: 780, h: 1688, alt: 'Versão mobile da landing page do personal trainer' },
  'bio-4plain': { src: '/works/bio-4plain.webp', w: 600, h: 1318, alt: 'Página de links da Bio 4PLAIN' },
};

export function WorkMock({ slug, mode, kind = 'site', className }: MockProps) {
  const key = slug === 'personal-trainer' && kind === 'phone' ? 'personal-trainer-mobile' : slug;
  const shot = SHOTS[key];
  return (
    <div className={className} data-slug={slug}>
      <div className={styles.frame} data-mode={mode}>
        {/* eslint-disable-next-line @next/next/no-img-element -- imagem estática já otimizada (webp), animada por transform */}
        <img
          className={styles.shot}
          data-kind={key}
          src={withBase(shot.src)}
          width={shot.w}
          height={shot.h}
          alt={mode === 'plain' ? shot.alt : ''}
          loading="lazy"
          decoding="async"
          draggable={false}
        />
      </div>
    </div>
  );
}
