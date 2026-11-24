/**
 * Canais de contato (docs/01 §7). Nenhum dado é inventado nem commitado: tudo vem de variáveis de ambiente
 * (`.env.example`). Canal sem dado válido não existe: nenhum botão quebrado. Este arquivo não importa nada
 * (o script `scripts/check-contact.mjs` o carrega direto).
 */
export type ChannelId = 'whatsapp' | 'instagram' | 'email';

export interface ContactChannel {
  readonly id: ChannelId;
  /** Nome do canal (nome acessível dos ícones). */
  readonly label: string;
  /** Link pronto. Vazio no e-mail: o endereço é montado no cliente (menos coleta por robôs). */
  readonly href: string;
  /** Instagram: @handle exibido ao lado do ícone. */
  readonly handle?: string;
  /** E-mail: partes do endereço, separadas de propósito. */
  readonly user?: string;
  readonly domain?: string;
}

type Env = Record<string, string | undefined>;

const clean = (v: string | undefined) => (v ?? '').trim();

/** WhatsApp: formato internacional, 10 a 15 dígitos. Aceita "+", espaços, hífens e parênteses na digitação e normaliza. */
export function normalizeWhatsapp(raw: string | undefined): string | null {
  const v = clean(raw).replace(/[\s\-().]/g, '').replace(/^\+/, '');
  return /^\d{10,15}$/.test(v) ? v : null;
}

export function normalizeEmail(raw: string | undefined): { user: string; domain: string } | null {
  const v = clean(raw);
  const m = /^([A-Za-z0-9._%+-]+)@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})$/.exec(v);
  return m ? { user: m[1]!, domain: m[2]! } : null;
}

/** Instagram: handle sem "@" (se vier com, o "@" é removido). */
export function normalizeInstagram(raw: string | undefined): string | null {
  const v = clean(raw).replace(/^@/, '');
  return /^[A-Za-z0-9._]{1,30}$/.test(v) ? v : null;
}

const LABELS: Record<ChannelId, string> = { whatsapp: 'WhatsApp', email: 'E-mail', instagram: 'Instagram' };

/** Só canais com dado válido, na ordem WhatsApp, e-mail, Instagram. */
export function getContactChannels(env: Env): ContactChannel[] {
  const out: ContactChannel[] = [];
  const wa = normalizeWhatsapp(env.NEXT_PUBLIC_WHATSAPP_NUMBER);
  if (wa) {
    const msg = clean(env.NEXT_PUBLIC_WHATSAPP_MESSAGE);
    out.push({ id: 'whatsapp', label: LABELS.whatsapp, href: `https://wa.me/${wa}${msg ? `?text=${encodeURIComponent(msg)}` : ''}` });
  }
  const em = normalizeEmail(env.NEXT_PUBLIC_CONTACT_EMAIL);
  if (em) out.push({ id: 'email', label: LABELS.email, href: '', user: em.user, domain: em.domain });
  const ig = normalizeInstagram(env.NEXT_PUBLIC_INSTAGRAM_HANDLE);
  if (ig) out.push({ id: 'instagram', label: LABELS.instagram, href: `https://instagram.com/${ig}`, handle: ig });
  return out;
}

/** As variáveis lidas diretamente (o Next só embute `NEXT_PUBLIC_*` quando o acesso é literal). */
export const contactEnv = (): Env => ({
  NEXT_PUBLIC_WHATSAPP_NUMBER: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
  NEXT_PUBLIC_WHATSAPP_MESSAGE: process.env.NEXT_PUBLIC_WHATSAPP_MESSAGE,
  NEXT_PUBLIC_CONTACT_EMAIL: process.env.NEXT_PUBLIC_CONTACT_EMAIL,
  NEXT_PUBLIC_INSTAGRAM_HANDLE: process.env.NEXT_PUBLIC_INSTAGRAM_HANDLE,
});
