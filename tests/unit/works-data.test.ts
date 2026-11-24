import { describe, expect, it } from 'vitest';
import { indexMeta, works, worksUi, workHref, workId } from '@/data/works';

describe('dados de Works', () => {
  it('tem as 4 obras na ordem do Figma, com slugs únicos', () => {
    expect(works.map((w) => w.slug)).toEqual(['metodo-eixo', 'bicho-de-casa', 'personal-trainer', 'bio-4plain']);
    expect(new Set(works.map((w) => w.slug)).size).toBe(4);
  });

  it('toda obra e todo texto de interface tem source', () => {
    for (const w of works) expect(['figma', 'usuário', 'proposta']).toContain(w.source);
    const walk = (o: unknown): void => {
      if (o && typeof o === 'object') {
        if ('text' in o && 'source' in o) {
          expect(['figma', 'usuário', 'proposta']).toContain((o as { source: string }).source);
          return;
        }
        Object.values(o).forEach(walk);
      }
    };
    walk(worksUi);
  });

  it('nenhum estudo é apresentado como trabalho de cliente', () => {
    expect(worksUi.indexNoteDesktop.text).toContain('Nenhum deles é trabalho de cliente');
    expect(worksUi.indexNoteMobile.text).toContain('Nenhum é trabalho de cliente');
    // Bio 4PLAIN é projeto da própria 4plain; os outros três são estudos sem cliente
    expect(works.filter((w) => w.fictional).map((w) => w.slug)).toEqual(['metodo-eixo', 'bicho-de-casa', 'personal-trainer']);
  });

  it('metadados do índice, âncoras e ids', () => {
    expect(indexMeta(works[0]!)).toBe('Estudo conceitual · 2026');
    expect(indexMeta(works[3]!)).toBe('Projeto de estudo · 2026');
    expect(workHref(works[1]!)).toBe('#obra-bicho-de-casa');
    expect(workId(works[1]!)).toBe('obra-bicho-de-casa');
  });

  it('o único dado pessoal fictício é o nome do Personal Trainer, marcado como estudo', () => {
    const pt = works.find((w) => w.slug === 'personal-trainer')!;
    expect(pt.description).toContain('identidade fictícia');
    expect(pt.mobile.description).toContain('fictícia');
  });
});
