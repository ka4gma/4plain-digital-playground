import type { Copy } from './types';

/** Copy do Hero A v2 (Figma 245:383). Textos do desenho aprovado. */
export const hero = {
  tagline: {
    text: 'Design e comunicação para negócios que precisam ser percebidos pelo seu valor.',
    source: 'figma',
  },
  /** Trecho da tese destacado em lime no estado plano. */
  taglineEmphasis: { text: 'percebidos pelo seu valor', source: 'figma' },
  signature: { text: '4PLAIN Studio · estúdio criativo e tecnológico', source: 'usuário' },
  wordmark: { text: '4PLAIN', source: 'figma' },
  /** Linha sob o título do Hero (texto dado pelo usuário em 2026-11-24). */
  descriptor: { text: 'Não criamos artes, resolvemos problemas', source: 'usuário' },
} as const satisfies Record<string, Copy>;

/** Preloader (Figma 212:112). */
export const preloader = {
  status: { text: 'Carregando fontes e imagens', source: 'figma' },
} as const satisfies Record<string, Copy>;

/** Manifesto (Figma 213:120/149/160 e 219:256/277). Texto e destaques do desenho aprovado. */
export const manifesto = {
  text: {
    text: 'TODO NEGÓCIO TEM VALOR. POUCOS SÃO VISTOS POR INTEIRO. A 4PLAIN FECHA A DISTÂNCIA ENTRE O QUE VOCÊ FAZ E O QUE O CLIENTE PERCEBE.',
    source: 'figma',
  },
  /** Palavras em lime quando acesas. */
  emphasis: ['VALOR.', 'VISTOS', '4PLAIN'],
  hintDesktop: { text: 'Dentro da lente, o texto já aparece aceso. A rolagem acende o resto.', source: 'figma' },
  hintMobile: { text: 'Na lupa, o texto já aparece aceso.', source: 'figma' },
} as const;

/** Connection (Figma 217:128 e mobile 219:313). A frase e o texto de apoio são os do desenho; os rótulos do CTA de e-mail são proposta. */
export const connection = {
  headline: { text: 'SEU NEGÓCIO JÁ TEM VALOR. FALTA SER VISTO.', source: 'figma' },
  lead: { text: 'Conte o que você faz. A 4plain cuida de como isso é percebido.', source: 'figma' },
  ctaWhatsapp: { text: 'Falar no WhatsApp', source: 'figma' },
  ctaWhatsappNote: { text: 'Orçamentos, dúvidas e ideias. Responde rápido por aqui.', source: 'figma' },
  ctaWhatsappNoteMobile: { text: 'Responde rápido por aqui.', source: 'figma' },
  ctaEmail: { text: 'Falar por e-mail', source: 'proposta' },
  ctaEmailNote: { text: 'Orçamentos, dúvidas e ideias. Respondemos por aqui.', source: 'proposta' },
  ctaEmailNoteMobile: { text: 'Respondemos por aqui.', source: 'proposta' },
  footer: { text: '4PLAIN Studio · 2026', source: 'figma' },
  backToTop: { text: 'Voltar ao topo', source: 'figma' },
  sectionLabel: { text: 'Contato', source: 'proposta' },
  channelLabels: { whatsapp: 'WhatsApp', instagram: 'Instagram', email: 'Enviar e-mail' },
} as const;

export const nav = {
  items: [
    { label: 'Trabalhos', href: '#trabalhos', source: 'figma' },
    { label: 'Processo', href: '#processo', source: 'figma' },
    { label: 'Capacidades', href: '#capacidades', source: 'figma' },
    { label: 'Contato', href: '#contato', source: 'figma' },
  ],
  menu: { text: 'Menu', source: 'figma' },
} as const;

export const a11y = {
  manifestoLabel: { text: 'Manifesto', source: 'proposta' },
  skipLink: { text: 'Ir para o conteúdo', source: 'proposta' },
  lensLayerNote: { text: 'Camada visual decorativa', source: 'proposta' },
} as const satisfies Record<string, Copy>;
