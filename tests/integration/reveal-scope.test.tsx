// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { RevealScope } from '@/features/lens/RevealScope';
import type { LensMode } from '@/features/lens/types';

function markup(render: (mode: LensMode) => React.ReactNode) {
  const html = renderToStaticMarkup(<RevealScope scene="entrance" render={render} />);
  const host = document.createElement('div');
  host.innerHTML = html;
  return host;
}

describe('RevealScope', () => {
  it('renderiza duas camadas na ordem plano, revelado', () => {
    const modes: LensMode[] = [];
    markup((mode) => {
      modes.push(mode);
      return <p>texto</p>;
    });
    expect(modes).toEqual(['plain', 'revealed']);
  });

  it('a camada revelada é aria-hidden e inert; a plana não', () => {
    const host = markup(() => <p>texto</p>);
    const plain = host.querySelector('[data-lens-layer="plain"]');
    const revealed = host.querySelector('[data-lens-layer="revealed"]');
    expect(plain?.getAttribute('aria-hidden')).toBeNull();
    expect(plain?.hasAttribute('inert')).toBe(false);
    expect(revealed?.getAttribute('aria-hidden')).toBe('true');
    expect(revealed?.hasAttribute('inert')).toBe(true);
  });

  it('o texto das duas camadas é o mesmo (sem conteúdo exclusivo na lente)', () => {
    const host = markup(() => <h1>4PLAIN</h1>);
    const text = (sel: string) => host.querySelector(sel)?.textContent;
    expect(text('[data-lens-layer="revealed"]')).toBe(text('[data-lens-layer="plain"]'));
  });

  it('IDs só na camada plana: nenhum ID duplicado', () => {
    const host = markup((mode) => (mode === 'plain' ? <h1 id="titulo">4PLAIN</h1> : <h1>4PLAIN</h1>));
    expect(host.querySelectorAll('#titulo')).toHaveLength(1);
    expect(host.querySelector('[data-lens-layer="revealed"] [id]')).toBeNull();
  });
});
