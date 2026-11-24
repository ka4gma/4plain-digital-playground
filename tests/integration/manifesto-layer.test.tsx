// @vitest-environment jsdom
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { Manifesto } from '@/features/scenes/manifesto/Manifesto';
import { manifesto } from '@/data/content.pt-br';

// LensController e o scrub exigem APIs de navegador; o teste cobre só a marcação.
vi.mock('@/features/lens/LensController', () => ({ LensController: () => null }));
vi.mock('@/features/cursor/LensCursor', () => ({ LensCursor: () => null }));
vi.mock('@/features/scenes/manifesto/ManifestoScrub', () => ({ ManifestoScrub: () => null }));

describe('Manifesto: camadas', () => {
  let container: HTMLElement;
  let plain: HTMLElement | null;
  let revealed: HTMLElement | null;
  beforeAll(() => {
    container = render(<Manifesto />).container;
    plain = container.querySelector('[data-lens-layer="plain"]');
    revealed = container.querySelector('[data-lens-layer="revealed"]');
  });

  it('seção com id e nome acessível', () => {
    const s = container.querySelector('section#manifesto');
    expect(s?.getAttribute('aria-label')).toBe('Manifesto');
  });

  it('a camada plana tem o texto completo, uma palavra por span, com os 3 destaques', () => {
    expect((plain?.textContent ?? '').replace(/\s+/g, ' ')).toContain(manifesto.text.text);
    expect(plain?.querySelectorAll('[data-w]').length).toBe(25);
    expect(plain?.querySelectorAll('[data-w][data-emph]').length).toBe(3);
  });

  it('a camada revelada é aria-hidden + inert, tem o mesmo texto e nenhum id, link ou campo', () => {
    expect(revealed?.getAttribute('aria-hidden')).toBe('true');
    expect(revealed?.hasAttribute('inert')).toBe(true);
    expect((revealed?.textContent ?? '').replace(/\s+/g, ' ')).toContain(manifesto.text.text);
    expect(revealed?.querySelectorAll('a, button, input, [tabindex], [id], [data-w]').length).toBe(0);
  });

  it('o texto aparece uma vez no conteúdo real (a sobreposição acesa é conteúdo gerado, não DOM)', () => {
    const all = (plain?.textContent ?? '').match(/TODO/g) ?? [];
    expect(all.length).toBe(1);
  });

  it('o trilho é decorativo (aria-hidden)', () => {
    expect(plain?.querySelector('[aria-hidden="true"]')).not.toBeNull();
  });
});
