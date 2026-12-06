// @vitest-environment jsdom
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { Process } from '@/features/scenes/process/Process';
import { processStages } from '@/data/process';

// Lente, nav e scrub exigem APIs de navegador; o teste cobre só a marcação.
vi.mock('@/features/lens/LensController', () => ({ LensController: () => null }));
vi.mock('@/features/cursor/LensCursor', () => ({ LensCursor: () => null }));
vi.mock('@/features/scenes/process/ProcessScrub', () => ({ ProcessScrub: () => null }));
vi.mock('@/features/nav/SiteNav', () => ({ SiteNav: () => null }));

describe('Process: marcação', () => {
  let container: HTMLElement;
  beforeAll(() => {
    container = render(<Process />).container;
  });

  it('seção #processo com nome acessível e lente de 240', () => {
    expect(container.querySelector('section#processo')?.getAttribute('aria-label')).toBe('Processo');
    expect(container.querySelector('[data-reveal-scope="process"]')?.getAttribute('data-lens-d')).toBe('240');
  });

  it('camada plana: 4 quadros com título e o texto completo de cada etapa', () => {
    const plain = container.querySelector('[data-lens-layer="plain"]')!;
    expect(plain.querySelectorAll('[data-i]').length).toBe(4);
    const text = (plain.textContent ?? '').replace(/\s+/g, ' ');
    for (const s of processStages) {
      expect(plain.querySelector(`#processo-etapa-${s.index}`)?.textContent?.replace(/\s+/g, ' ').trim()).toBe(s.name);
      expect(text).toContain(s.lead);
      expect(text).toContain(s.approval);
      for (const b of s.substeps) expect(text).toContain(b.name);
    }
  });

  it('camada revelada: decorativa, sem ids, com o motivo no nível 4 em todos os quadros', () => {
    const rev = container.querySelector('[data-lens-layer="revealed"]')!;
    expect(rev.getAttribute('aria-hidden')).toBe('true');
    expect(rev.hasAttribute('inert')).toBe(true);
    expect(rev.querySelectorAll('[id]').length).toBe(0);
    // 4 quadros estáticos (fallback) + o motivo "vivo" da lente, fixo no nível 4
    expect([...rev.querySelectorAll('[data-level]')].map((m) => m.getAttribute('data-level'))).toEqual(['4', '4', '4', '4', '4']);
    expect(rev.querySelectorAll('[data-live]').length).toBe(0);
  });

  it('camada plana: motivo nos níveis 1 a 4, um por quadro, mais um motivo vivo que segue a etapa', () => {
    const plain = container.querySelector('[data-lens-layer="plain"]')!;
    expect([...plain.querySelectorAll('[data-level]')].map((m) => m.getAttribute('data-level'))).toEqual(['1', '2', '3', '4']);
    expect(plain.querySelectorAll('[data-live]').length).toBe(1);
  });

  it('mapa: 4 etapas, 7 fases, sem a nota interna de premissa', () => {
    const map = container.querySelector('section#processo-mapa')!;
    expect(map.querySelectorAll('article').length).toBe(4);
    expect(map.querySelectorAll('li').length).toBe(7);
    expect(map.textContent).not.toContain('Premissa a confirmar');
    expect(map.querySelector('h2')?.textContent).toBe('4 etapas, 7 fases');
  });
});
