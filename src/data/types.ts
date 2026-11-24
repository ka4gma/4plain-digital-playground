/** Origem de cada texto. `proposta` precisa de aprovação antes de ir para produção. */
export type ContentSource = 'figma' | 'usuário' | 'proposta';

export interface Copy {
  readonly text: string;
  readonly source: ContentSource;
}

export type SceneId = 'entrance' | 'manifesto' | 'works' | 'work-detail' | 'process' | 'capabilities' | 'connection';
