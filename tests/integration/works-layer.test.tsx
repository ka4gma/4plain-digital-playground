// @vitest-environment jsdom
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { Works } from '@/features/scenes/works/Works';
import { works } from '@/data/works';

// Lente, nav e controlador exigem APIs de navegador; o teste cobre só a marcação.
vi.mock('@/features/lens/LensController', () => ({ LensController: () => null }));
vi.mock('@/features/cursor/LensCursor', () => ({ LensCursor: () => null }));
vi.mock('@/features/scenes/works/WorksController', () => ({ WorksController: () => null }));
vi.mock('@/features/nav/SiteNav', () => ({ SiteNav: () => null }));

describe('Works: marcação', () => {
  let container: HTMLElement;
  beforeAll(() => {
    container = render(<Works />).container;
  });

  it('seção #trabalhos com nome acessível e duas cenas de lente', () => {
    expect(container.querySelector('section#trabalhos')?.getAttribute('aria-label')).toBe('Trabalhos');
    expect(container.querySelector('[data-reveal-scope="works"]')?.getAttribute('data-lens-d')).toBe('300');
    expect(container.querySelector('[data-reveal-scope="work-detail"]')).not.toBeNull();
  });

  it('índice: 4 links para as obras só na camada plana', () => {
    const idx = container.querySelector('[data-reveal-scope="works"]')!;
    const plainLinks = idx.querySelectorAll('[data-lens-layer="plain"] a[data-work-link]');
    expect([...plainLinks].map((a) => a.getAttribute('href'))).toEqual(works.map((w) => `#obra-${w.slug}`));
    expect(idx.querySelectorAll('[data-lens-layer="revealed"] a').length).toBe(0);
  });

  it('índice: a camada revelada é decorativa e traz o mock das 4 obras', () => {
    const rev = container.querySelector('[data-reveal-scope="works"] [data-lens-layer="revealed"]')!;
    expect(rev.getAttribute('aria-hidden')).toBe('true');
    expect(rev.hasAttribute('inert')).toBe(true);
    expect(rev.querySelectorAll('[data-slug][class*="idxMock"]').length).toBe(4);
  });

  it('obras: 4 artigos com id e título na camada plana; sem ids na revelada', () => {
    const plain = container.querySelector('[data-reveal-scope="work-detail"] [data-lens-layer="plain"]')!;
    const rev = container.querySelector('[data-reveal-scope="work-detail"] [data-lens-layer="revealed"]')!;
    expect([...plain.querySelectorAll('article')].map((a) => a.id)).toEqual(works.map((w) => `obra-${w.slug}`));
    expect(rev.querySelectorAll('[id]').length).toBe(0);
    expect(rev.querySelectorAll('button').length).toBe(0);
    expect(plain.querySelectorAll('button[data-works-back]').length).toBe(4);
  });

  it('"Próximo" existe nas 3 primeiras obras e aponta para a seguinte; a última não tem', () => {
    const nexts = [...container.querySelectorAll('[data-lens-layer="plain"] button[data-works-next]')].map((b) => b.getAttribute('data-works-next'));
    expect(nexts).toEqual(['bicho-de-casa', 'personal-trainer', 'bio-4plain']);
  });

  it('cada obra mostra natureza, ano, escopo e situação e o texto do Figma', () => {
    const art = container.querySelector('#obra-bicho-de-casa')!;
    const text = (art.textContent ?? '').replace(/\s+/g, ' ');
    expect(text).toContain('Estudo conceitual');
    expect(text).toContain('Identidade, UI no Figma, front-end em React');
    expect(text).toContain('Fase 1 implementada, sem animações');
    expect(text).toContain('Pet shop e clínica veterinária fictícios.');
    expect(art.querySelectorAll('dl > div').length).toBe(4);
  });
});
