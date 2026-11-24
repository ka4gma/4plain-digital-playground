import type { Copy } from './types';

export const siteName = '4PLAIN Studio';

/** Título da aba e do resultado de busca (até ~60 caracteres). */
export const siteTitle = '4PLAIN Studio | Design e comunicação para negócios';

/** Frase do Hero (dada pelo usuário) e descrição para busca e compartilhamento (até ~160 caracteres). */
export const siteSlogan = 'Quer crescer? Precisa aparecer';

export const siteDescription: Copy = {
  text: 'Quer crescer? Precisa aparecer. A 4PLAIN é um estúdio criativo e tecnológico: design e comunicação para negócios que precisam ser percebidos pelo seu valor.',
  source: 'usuário',
};

export const siteLang = 'pt-BR';

export function getSiteUrl(env: NodeJS.ProcessEnv = process.env): string | undefined {
  const raw = env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return undefined;
  try {
    return new URL(raw).origin;
  } catch {
    return undefined;
  }
}
