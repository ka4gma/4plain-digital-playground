import { describe, expect, it } from 'vitest';
import { processStages, processUi, stepFromProgress, substepCount } from '@/data/process';

describe('dados de Process', () => {
  it('4 etapas na ordem do Figma e 7 subetapas no total', () => {
    expect(processStages.map((s) => s.name)).toEqual(['DIAGNOSTICAR', 'DIRECIONAR', 'CONSTRUIR', 'REFINAR E ENTREGAR']);
    expect(processStages.map((s) => s.index)).toEqual([1, 2, 3, 4]);
    expect(substepCount).toBe(7);
    expect(processStages.map((s) => s.substeps.length)).toEqual([1, 1, 2, 3]);
  });

  it('códigos das subetapas seguem etapa.n e toda etapa tem uma aprovação', () => {
    for (const s of processStages) {
      s.substeps.forEach((b, i) => expect(b.code).toBe(`${s.index}.${i + 1}`));
      expect(s.approval.length).toBeGreaterThan(5);
      expect(s.nameLines.join(' ')).toBe(s.name);
      expect(['figma', 'usuário', 'proposta']).toContain(s.source);
    }
  });

  it('a última etapa só publica com o aval do cliente', () => {
    expect(processStages[3]!.approval).toBe('Só publicamos com o seu aval.');
  });

  it('textos de interface com source', () => {
    expect(processUi.eyebrow(2)).toEqual({ text: 'Etapa 2 de 4', source: 'figma' });
    expect(processUi.mapTitle.source).toBe('figma');
  });
});

describe('stepFromProgress', () => {
  it('um quarto por etapa, sem sobreposição', () => {
    expect([0, 0.1, 0.2499].map(stepFromProgress)).toEqual([1, 1, 1]);
    expect([0.25, 0.4, 0.4999].map(stepFromProgress)).toEqual([2, 2, 2]);
    expect([0.5, 0.7].map(stepFromProgress)).toEqual([3, 3]);
    expect([0.75, 0.99, 1].map(stepFromProgress)).toEqual([4, 4, 4]);
  });

  it('limita valores fora de 0..1', () => {
    expect(stepFromProgress(-3)).toBe(1);
    expect(stepFromProgress(7)).toBe(4);
  });
});
