import { describe, expect, it } from 'vitest';
import { getContactChannels } from '@/data/contact';

describe('getContactChannels', () => {
  it('não devolve canais sem configuração', () => {
    expect(getContactChannels({})).toEqual([]);
  });

  it('monta o WhatsApp só com número válido, sem inventar valores', () => {
    const [ch] = getContactChannels({ NEXT_PUBLIC_WHATSAPP_NUMBER: '+55 (11) 99999-0000' });
    expect(ch?.id).toBe('whatsapp');
    expect(ch?.href).toBe('https://wa.me/5511999990000');
  });

  it('codifica a mensagem pré-preenchida', () => {
    const [ch] = getContactChannels({ NEXT_PUBLIC_WHATSAPP_NUMBER: '5511999990000', NEXT_PUBLIC_WHATSAPP_MESSAGE: 'Olá, quero falar' });
    expect(ch?.href).toBe('https://wa.me/5511999990000?text=Ol%C3%A1%2C%20quero%20falar');
  });

  it('ignora número curto demais e e-mail malformado', () => {
    expect(getContactChannels({ NEXT_PUBLIC_WHATSAPP_NUMBER: '12345', NEXT_PUBLIC_CONTACT_EMAIL: 'sem-arroba' })).toEqual([]);
  });

  it('aceita e-mail válido e handle com @', () => {
    const channels = getContactChannels({ NEXT_PUBLIC_CONTACT_EMAIL: 'oi@exemplo.com', NEXT_PUBLIC_INSTAGRAM_HANDLE: '@estudio.4plain' });
    expect(channels.map((c) => c.id)).toEqual(['email', 'instagram']);
    expect(channels[1]?.href).toBe('https://instagram.com/estudio.4plain');
  });

  it('rejeita handle com caracteres inválidos', () => {
    expect(getContactChannels({ NEXT_PUBLIC_INSTAGRAM_HANDLE: 'nome com espaço' })).toEqual([]);
  });
});
