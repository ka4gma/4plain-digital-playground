import type { ContentSource } from './types';

export type WorkSlug = 'metodo-eixo' | 'bicho-de-casa' | 'personal-trainer' | 'bio-4plain';

/** Textos do M4 Works (Figma 216:128/171/231, 215:289, 216:289 e mobile 221:352/180/227/274/305). */
export interface Work {
  readonly slug: WorkSlug;
  readonly title: string;
  /** Título nas páginas de obra (desktop): quebra de linha do desenho. Método Eixo é vertical e fica numa linha. */
  readonly titleLines: readonly string[];
  /** Título nas páginas de obra (mobile). */
  readonly titleLinesMobile: readonly string[];
  readonly nature: 'Estudo conceitual' | 'Projeto de estudo';
  readonly year: string;
  readonly scope: string;
  readonly status: string;
  readonly description: string;
  /** Textos mais curtos do desenho mobile (o Figma mobile não tem a linha "Escopo"). */
  readonly mobile: { readonly status: string; readonly description: string };
  /** Estudo sem cliente. Reforçado no rodapé do índice. */
  readonly fictional: boolean;
  readonly source: ContentSource;
}

const activeWorks: readonly Work[] = [
  {
    slug: 'metodo-eixo',
    title: 'MÉTODO EIXO',
    titleLines: ['MÉTODO EIXO'],
    titleLinesMobile: ['MÉTODO', 'EIXO'],
    nature: 'Estudo conceitual',
    year: '2026',
    scope: 'Direção de arte, design de landing page, mockups',
    status: 'Finalizado e congelado (peça de portfólio)',
    description:
      'Landing page de um infoproduto fictício, construída só no Figma. Prova de método: direção de arte, hierarquia de oferta e mockups responsivos.',
    mobile: {
      status: 'Finalizado e congelado',
      description: 'LP de um infoproduto fictício, construída só no Figma: direção de arte, hierarquia de oferta e mockups responsivos.',
    },
    fictional: true,
    source: 'figma',
  },
  {
    slug: 'bicho-de-casa',
    title: 'BICHO DE CASA',
    titleLines: ['BICHO', 'DE CASA'],
    titleLinesMobile: ['BICHO', 'DE CASA'],
    nature: 'Estudo conceitual',
    year: '2026',
    scope: 'Identidade, UI no Figma, front-end em React',
    status: 'Fase 1 implementada, sem animações',
    description: 'Pet shop e clínica veterinária fictícios. Do Figma ao React com sistema de design próprio e conteúdo marcado como pendente.',
    mobile: {
      status: 'Fase 1 implementada',
      description: 'Pet shop e clínica veterinária fictícios. Do Figma ao React com sistema de design próprio.',
    },
    fictional: true,
    source: 'figma',
  },
  {
    slug: 'personal-trainer',
    title: 'PERSONAL TRAINER',
    titleLines: ['PERSONAL', 'TRAINER'],
    titleLinesMobile: ['PERSONAL', 'TRAINER'],
    nature: 'Estudo conceitual',
    year: '2026',
    scope: 'Direção de arte, wireframes, mock de hero',
    status: 'Direção aprovada; wireframes em revisão',
    description: 'Landing de personal trainer com identidade fictícia: Caio Brandão. Estuda tipografia editorial e fotografia em fundo escuro.',
    mobile: {
      status: 'Direção aprovada; wireframes em revisão',
      description: 'Landing de identidade fictícia (Caio Brandão). Estuda tipografia editorial em fundo escuro.',
    },
    fictional: true,
    source: 'figma',
  },
];

/** Obras pausadas: fora do site por decisão do usuário (2026-11-25); dados, imagem (public/works) e CSS ficam para voltar depois. */
export const pausedWorks: readonly Work[] = [
  {
    slug: 'bio-4plain',
    title: 'BIO 4PLAIN',
    titleLines: ['BIO', '4PLAIN'],
    titleLinesMobile: ['BIO', '4PLAIN'],
    nature: 'Projeto de estudo',
    year: '2026',
    scope: 'Página de links, Figma para React, motion',
    status: 'Etapas 1 a 4 e motion concluídos',
    description:
      'A página de links da própria 4plain: tokens no Figma, componentes e animações em Motion. É a origem do design system usado aqui.',
    mobile: {
      status: 'Etapas 1 a 4 e motion',
      description: 'A página de links da 4plain: tokens no Figma, componentes e animações em Motion.',
    },
    fictional: false,
    source: 'figma',
  },
];

/** Obras exibidas no site (índice, páginas de obra e navegação "Próximo"). */
export const works: readonly Work[] = activeWorks;

/** Textos de interface do M4 (rótulos do desenho e nomes acessíveis). */
export const worksUi = {
  indexNoteDesktop: { text: 'Seleção de estudos conceituais e projetos experimentais da 4plain. Nenhum deles é trabalho de cliente.', source: 'figma' },
  indexNoteMobile: { text: 'Estudos conceituais e projetos experimentais. Nenhum é trabalho de cliente.', source: 'figma' },
  back: { text: 'Trabalhos', source: 'figma' },
  nextPrefix: { text: 'Próximo:', source: 'figma' },
  labels: {
    nature: { text: 'Natureza', source: 'figma' },
    year: { text: 'Ano', source: 'figma' },
    scope: { text: 'Escopo', source: 'figma' },
    status: { text: 'Situação', source: 'figma' },
  },
  sectionLabel: { text: 'Trabalhos', source: 'proposta' },
  indexLabel: { text: 'Lista de trabalhos', source: 'proposta' },
  backLabel: { text: 'Voltar para a lista de trabalhos', source: 'proposta' },
  mockNote: { text: 'Composição ilustrativa do estudo', source: 'proposta' },
} as const;

export const indexMeta = (w: Work) => `${w.nature} · ${w.year}`;
export const workHref = (w: Work) => `#obra-${w.slug}`;
export const workId = (w: Work) => `obra-${w.slug}`;
