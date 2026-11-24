import { describe, expect, it } from 'vitest';
import { a11y, hero, nav } from '@/data/content.pt-br';
import { siteDescription } from '@/data/site';

const SOURCES = new Set(['figma', 'usuário', 'proposta']);

describe('conteúdo do Hero A v2', () => {
  it('todo texto declara a origem', () => {
    const copies = [...Object.values(hero), ...Object.values(a11y), siteDescription, nav.menu];
    for (const c of copies) expect(SOURCES.has(c.source)).toBe(true);
    for (const item of nav.items) expect(SOURCES.has(item.source)).toBe(true);
  });

  it('a frase em destaque faz parte da tese', () => {
    expect(hero.tagline.text.includes(hero.taglineEmphasis.text)).toBe(true);
  });

  it('mantém os textos aprovados no Figma', () => {
    expect(hero.tagline.text).toBe('Design e comunicação para negócios que precisam ser percebidos pelo seu valor.');
    expect(nav.items.map((i) => i.label)).toEqual(['Trabalhos', 'Processo', 'Capacidades', 'Contato']);
  });

  it('não há fotografia pessoal na assinatura', () => {
    expect(hero.signature.text).not.toMatch(/Kauã|Ribeiro/);
  });
});
