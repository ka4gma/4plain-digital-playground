// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Entrance } from '@/features/scenes/entrance/Entrance';
import { hero } from '@/data/content.pt-br';

// LensController exige APIs de navegador; o teste cobre só a marcação.
vi.mock('@/features/lens/LensController', () => ({ LensController: () => null }));
vi.mock('@/features/cursor/LensCursor', () => ({ LensCursor: () => null }));
vi.mock('@/features/halftone/HalftoneWord', () => ({ HalftoneWord: () => null }));
vi.mock('@/features/scenes/entrance/HeroWave', () => ({ HeroWave: () => null }));
vi.mock('@/features/scenes/entrance/HeroWordWave', () => ({ HeroWordWave: () => null }));

describe('Hero: camadas', () => {
  let container: HTMLElement;
  let revealed: HTMLElement | null;
  beforeAll(() => {
    container = render(<Entrance />).container;
    revealed = container.querySelector('[aria-hidden="true"][inert]');
  });

  it('existe uma camada revelada aria-hidden + inert', () => {
    expect(revealed).not.toBeNull();
  });

  it('camada revelada não tem links, botões, ids de conteúdo nem campos focáveis', () => {
    const bad = Array.from(revealed?.querySelectorAll('a, button, summary, details, input, [tabindex], [id]:not(clipPath)') ?? []).map((e) => e.outerHTML.slice(0, 120));
    expect(bad).toEqual([]);
  });

  it('camada plana tem um único h1 e a navegação real', () => {
    expect(container.querySelectorAll('h1').length).toBe(1);
    expect(container.querySelectorAll('nav a').length).toBeGreaterThanOrEqual(4);
  });

  it('camada revelada não traz texto que não exista na plana', () => {
    const text = (revealed?.textContent ?? '').replace(/\s+/g, ' ');
    expect(text).toContain(hero.wordmark.text);
    expect(text).not.toMatch(/undefined|null/);
  });

  it('sem campo de ondas e sem a frase/assinatura à esquerda (removidos; texto novo vem depois)', () => {
    expect(container.querySelector('[data-wave-field]')).toBeNull();
    const all = (container.textContent ?? '').replace(/\s+/g, ' ');
    expect(all).not.toContain(hero.tagline.text.slice(0, 10));
    expect(all).not.toContain(hero.signature.text);
  });

  it('letras da palavra revelada existem como spans individuais', () => {
    const letters = revealed?.querySelectorAll('[data-wave-letter]') ?? [];
    expect(letters.length).toBe(6);
  });
});
