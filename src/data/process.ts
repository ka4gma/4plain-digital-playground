import type { ContentSource } from './types';

/** M5 Process (Figma 217:176/256/335/411, mapa 240:412, mobile 221:390/467/543/616). */
export interface Substep {
  readonly code: string;
  readonly name: string;
  readonly note: string;
}

export interface ProcessStage {
  readonly index: 1 | 2 | 3 | 4;
  /** Nome em caixa alta (título em contorno). Etapa 4 quebra em duas linhas no desenho. */
  readonly name: string;
  readonly nameLines: readonly string[];
  /** Frase de abertura (desktop) e a versão curta do mobile. */
  readonly lead: string;
  readonly leadMobile: string;
  /** "Você recebe" (desktop) e a versão curta do mobile. */
  readonly receives: string;
  readonly receivesMobile: string;
  /** O que o cliente aprova no fim da etapa. */
  readonly approval: string;
  readonly substeps: readonly Substep[];
  readonly source: ContentSource;
}

export const processStages: readonly ProcessStage[] = [
  {
    index: 1,
    name: 'DIAGNOSTICAR',
    nameLines: ['DIAGNOSTICAR'],
    lead: 'Olhamos o que já existe antes de desenhar qualquer coisa: conteúdo real, imagens, referências e o que o público precisa entender.',
    leadMobile: 'Olhamos o que já existe antes de desenhar: conteúdo real, imagens e o que o público precisa entender.',
    receives: 'Diagnóstico, inventário de conteúdo e perguntas em aberto.',
    receivesMobile: 'Diagnóstico e perguntas em aberto.',
    approval: 'Você aprova o diagnóstico.',
    substeps: [{ code: '1.1', name: 'Descoberta', note: 'Auditoria, conteúdo real e referências' }],
    source: 'figma',
  },
  {
    index: 2,
    name: 'DIRECIONAR',
    nameLines: ['DIRECIONAR'],
    lead: 'Antes de desenhar, definimos o problema e a ideia que o resolve. Dessa ideia saem cores, tipografia, imagem e movimento.',
    leadMobile: 'Definimos o problema e a ideia que o resolve. Dela saem cores, tipografia, imagem e movimento.',
    receives: 'Uma ideia central, a paleta, as fontes e uma página-guia para aprovar.',
    receivesMobile: 'Ideia central, paleta, fontes e página-guia.',
    approval: 'Você aprova a direção.',
    substeps: [{ code: '2.1', name: 'Direção criativa', note: 'Ideia central, paleta, fontes e página-guia' }],
    // Reescrita aprovada pelo usuário em 2026-11-25 (antes: texto do Figma 217:256).
    source: 'usuário',
  },
  {
    index: 3,
    name: 'CONSTRUIR',
    nameLines: ['CONSTRUIR'],
    lead: 'Arquitetura e implementação em etapas curtas, cada uma conferida na tela, no celular e no desktop.',
    leadMobile: 'Implementação em etapas curtas, cada uma conferida no celular e no desktop.',
    receives: 'O site funcionando, seção por seção.',
    receivesMobile: 'O site funcionando, seção por seção.',
    approval: 'Você aprova cada seção.',
    substeps: [
      { code: '3.1', name: 'Arquitetura', note: 'Stack, estrutura e plano' },
      { code: '3.2', name: 'Implementação', note: 'Seção a seção, com conferência visual' },
    ],
    source: 'figma',
  },
  {
    index: 4,
    name: 'REFINAR E ENTREGAR',
    nameLines: ['REFINAR E', 'ENTREGAR'],
    lead: 'Acabamento visual, movimento, acessibilidade e desempenho. Só depois, a publicação.',
    leadMobile: 'Acabamento, movimento, acessibilidade e desempenho. Só depois, a publicação.',
    receives: 'O site pronto e a documentação do que foi decidido.',
    receivesMobile: 'O site pronto e a documentação.',
    approval: 'Só publicamos com o seu aval.',
    substeps: [
      { code: '4.1', name: 'Refinamento visual', note: 'Acabamento e movimento' },
      { code: '4.2', name: 'QA', note: 'Acessibilidade, desempenho, responsivo' },
      { code: '4.3', name: 'Entrega', note: 'Documentação; publicar só com seu aval' },
    ],
    source: 'figma',
  },
];

/** Textos de interface do M5. */
export const processUi = {
  sectionLabel: { text: 'Processo', source: 'proposta' },
  eyebrow: (n: number) => ({ text: `Etapa ${n} de 4`, source: 'figma' }),
  receivesLabel: { text: 'Você recebe', source: 'figma' },
  substepsLabel: { text: 'Subetapas', source: 'figma' },
  mapTitle: { text: '4 etapas, 7 fases', source: 'figma' },
  mapLead: { text: 'O cliente acompanha 4 etapas, cada uma com uma aprovação. Por dentro, o trabalho segue as 7 fases do método da 4plain.', source: 'figma' },
  stageLabel: (n: number) => ({ text: `Etapa ${n}`, source: 'figma' }),
  mapLabel: { text: 'Mapa das etapas e fases', source: 'proposta' },
  progressLabel: { text: 'Progresso do processo', source: 'proposta' },
} as const;

/** Mantém o contrato do plano: 7 subetapas no total (1 + 1 + 2 + 3). */
export const substepCount = processStages.reduce((n, s) => n + s.substeps.length, 0);

/** Etapa (1..4) para o progresso de rolagem (0..1) da seção. Cada etapa ocupa um quarto, sem sobreposição. */
export function stepFromProgress(p: number): 1 | 2 | 3 | 4 {
  const i = Math.floor(Math.min(0.9999, Math.max(0, p)) * 4) + 1;
  return i as 1 | 2 | 3 | 4;
}
