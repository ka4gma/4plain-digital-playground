import type { ContentSource } from './types';

/**
 * Política de Privacidade (rascunho, `proposta`: precisa de aprovação e de revisão jurídica antes de valer como documento oficial).
 * Descreve só o que o site faz hoje: sem formulário, sem cookies, sem analytics, fontes e imagens próprias. Se isso mudar, o texto muda junto.
 * Razão social e CNPJ não são inventados: entram só com `NEXT_PUBLIC_LEGAL_NAME` e `NEXT_PUBLIC_LEGAL_ID`.
 */
export const privacy = {
  source: 'proposta' as ContentSource,
  title: 'Política de Privacidade',
  updated: 'Atualizada em 25 de novembro de 2026',
  intro:
    'Esta página explica, em linguagem direta, como o site da 4PLAIN Studio trata dados pessoais, conforme a Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018).',
  back: 'Voltar ao início',
  footerLink: 'Privacidade',
  contactTitle: 'Como falar com a gente',
  sections: [
    {
      id: 'resumo',
      title: 'Resumo',
      body: [
        'O site não tem formulário, cadastro, login, cookies, ferramentas de análise nem publicidade. Enquanto você navega, a 4PLAIN não coleta dados pessoais seus.',
      ],
    },
    {
      id: 'hospedagem',
      title: 'Dados técnicos da hospedagem',
      body: [
        'O site fica hospedado na Vercel. Como em qualquer hospedagem, o servidor pode registrar dados técnicos de acesso, como endereço IP, navegador, sistema e horário, para entregar o site, manter a segurança e achar falhas. Esses registros são tratados pela Vercel, conforme a política dela. A 4PLAIN não os usa para identificar visitantes nem para montar perfis.',
        'As fontes e as imagens do site vêm do próprio site: não há chamadas a serviços externos de fontes ou de mídia.',
      ],
    },
    {
      id: 'contato',
      title: 'Quando você entra em contato',
      body: [
        'Ao falar com a gente por WhatsApp, e-mail ou Instagram, esses serviços recebem e tratam a sua mensagem e os seus dados (como nome, número ou perfil), segundo as políticas deles.',
        'Usamos o que você enviar só para responder, entender o seu projeto e, se houver contratação, executá-la. A base legal é a realização de procedimentos preliminares a um contrato e o legítimo interesse (LGPD, art. 7º, V e IX). Guardamos a conversa pelo tempo necessário para isso e para cumprir obrigações legais.',
      ],
    },
    {
      id: 'cookies',
      title: 'Cookies',
      body: ['O site não define cookies. Se isso mudar, por exemplo com uma ferramenta de análise, vamos avisar aqui e pedir o seu consentimento antes.'],
    },
    {
      id: 'compartilhamento',
      title: 'Compartilhamento',
      body: ['Não vendemos dados pessoais. Só os compartilhamos com os serviços citados acima (hospedagem e canais de contato) e quando a lei exigir.'],
    },
    {
      id: 'direitos',
      title: 'Seus direitos',
      body: [
        'Pela LGPD (art. 18) você pode pedir confirmação de que tratamos seus dados, acesso, correção, anonimização, eliminação, portabilidade, informação sobre compartilhamento e revogação de consentimento.',
        'Para fazer um pedido, use qualquer canal abaixo. Se achar que não resolvemos, você pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).',
      ],
    },
    {
      id: 'controlador',
      title: 'Quem é o controlador',
      body: ['O controlador dos dados é a 4PLAIN Studio.'],
    },
    {
      id: 'mudancas',
      title: 'Mudanças nesta política',
      body: ['Podemos atualizar esta página. A data no topo mostra a última revisão.'],
    },
  ],
} as const;
