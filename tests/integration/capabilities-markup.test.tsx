// @vitest-environment jsdom
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { Capabilities } from '@/features/scenes/capabilities/Capabilities';
import { capabilityChips } from '@/data/capabilities';

// O controlador de física exige APIs de navegador; o teste cobre só a marcação (estado assentado do SSR).
vi.mock('@/features/scenes/capabilities/CapabilitiesPhysics', () => ({ CapabilitiesPhysics: () => null }));

describe('Capabilities: marcação', () => {
  let container: HTMLElement;
  beforeAll(() => {
    container = render(<Capabilities />).container;
  });

  it('seção com título acessível', () => {
    const s = container.querySelector('section#capacidades')!;
    expect(s.getAttribute('aria-labelledby')).toBe('capacidades-titulo');
    expect(container.querySelector('#capacidades-titulo')?.textContent).toBe('CAPACIDADES');
  });

  it('8 peças na ordem do Figma, texto legível uma única vez (a camada sólida é aria-hidden)', () => {
    const items = [...container.querySelectorAll('li[data-chip]')];
    expect(items.map((li) => li.firstElementChild?.textContent)).toEqual(capabilityChips.map((c) => c.label));
    for (const li of items) expect(li.querySelector('[aria-hidden="true"]')?.textContent).toBe(li.firstElementChild?.textContent);
  });

  it('nasce assentada: todas com data-set e só Identidade visual e Motion design em destaque', () => {
    const items = [...container.querySelectorAll('li[data-chip]')];
    expect(items.every((li) => li.hasAttribute('data-set'))).toBe(true);
    expect(items.filter((li) => li.hasAttribute('data-accent')).map((li) => li.getAttribute('data-chip'))).toEqual(['identidade-visual', 'motion-design']);
  });

  it('posições assentadas do desktop vêm do Figma e as do mobile da simulação (dentro das margens)', () => {
    const first = container.querySelector<HTMLElement>('li[data-chip="direcao-de-arte"]')!;
    expect(first.style.getPropertyValue('--x')).toBe('63');
    expect(first.style.getPropertyValue('--y')).toBe('724');
    for (const li of container.querySelectorAll<HTMLElement>('li[data-chip]')) {
      const mx = Number(li.style.getPropertyValue('--mx'));
      const mw = Number(li.style.getPropertyValue('--mw'));
      expect(mx).toBeGreaterThanOrEqual(19.9);
      expect(mx + mw).toBeLessThanOrEqual(370.1);
    }
  });

  it('a dica de arrastar existe (visível só no mobile)', () => {
    expect(container.textContent).toContain('Arraste as peças. Elas caem e se apoiam.');
  });
});
