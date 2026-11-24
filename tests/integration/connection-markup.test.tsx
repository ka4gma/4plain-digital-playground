// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { ConnectionLayer } from '@/features/scenes/connection/ConnectionLayer';
import { getContactChannels } from '@/data/contact';

vi.mock('@/features/scenes/connection/EmailButton', () => ({
  EmailButton: ({ user, domain, label, children }: { user: string; domain: string; label: string; children: React.ReactNode }) => (
    <button type="button" aria-label={label} data-u={user} data-d={domain}>
      {children}
    </button>
  ),
}));

const FAKE = { NEXT_PUBLIC_WHATSAPP_NUMBER: '5511999990000', NEXT_PUBLIC_CONTACT_EMAIL: 'teste@exemplo.com', NEXT_PUBLIC_INSTAGRAM_HANDLE: 'estudio.exemplo' };

describe('Connection: marcação', () => {
  it('sem canais: frase e rodapé, nenhum botão de contato', () => {
    const { container } = render(<ConnectionLayer mode="plain" channels={[]} />);
    expect(container.querySelector('h2')?.textContent).toBe('SEU NEGÓCIO JÁ TEM VALOR. FALTA SER VISTO.');
    expect(container.querySelectorAll('a[href^="https://"], button').length).toBe(0);
    expect(container.querySelector('a[href="#topo"]')?.textContent).toContain('Voltar ao topo');
  });

  it('com os 3 canais: CTA do WhatsApp, 3 ícones com nome acessível e @handle', () => {
    const { container } = render(<ConnectionLayer mode="plain" channels={getContactChannels(FAKE)} />);
    const cta = container.querySelector('a[href^="https://wa.me/"]')!;
    expect(cta.textContent).toContain('Falar no WhatsApp');
    expect(cta.getAttribute('rel')).toContain('noopener');
    const labels = [...container.querySelectorAll('ul a, ul button')].map((n) => n.getAttribute('aria-label'));
    expect(labels).toEqual(['WhatsApp', 'Enviar e-mail', 'Instagram']);
    expect(container.textContent).toContain('@estudio.exemplo');
  });

  it('o e-mail nunca aparece inteiro no HTML (partes separadas em atributos)', () => {
    const { container } = render(<ConnectionLayer mode="plain" channels={getContactChannels({ NEXT_PUBLIC_CONTACT_EMAIL: 'teste@exemplo.com' })} />);
    expect(container.innerHTML).not.toContain('teste@exemplo.com');
    expect(container.querySelector('button[data-u="teste"][data-d="exemplo.com"]')).not.toBeNull();
  });

  it('sem WhatsApp, o CTA principal passa para o e-mail', () => {
    const { container } = render(<ConnectionLayer mode="plain" channels={getContactChannels({ NEXT_PUBLIC_CONTACT_EMAIL: 'teste@exemplo.com' })} />);
    expect(container.textContent).toContain('Falar por e-mail');
    expect(container.querySelector('a[href^="https://wa.me/"]')).toBeNull();
  });

  it('camada revelada: só a frase e o apoio, sem links nem botões', () => {
    const { container } = render(<ConnectionLayer mode="revealed" channels={getContactChannels(FAKE)} />);
    expect(container.querySelector('h2')?.textContent).toContain('FALTA SER VISTO');
    expect(container.querySelectorAll('a, button').length).toBe(0);
    expect(container.querySelector('[id]')).toBeNull();
  });
});
