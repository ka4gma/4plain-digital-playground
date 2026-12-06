import type { Copy } from './types';

export const siteName = '4PLAIN Studio';

/** Título da aba e do resultado de busca (até ~60 caracteres). */
export const siteTitle = '4PLAIN Studio | Design e comunicação para negócios';

/** Frase do Hero (dada pelo usuário) e descrição para busca e compartilhamento (até ~160 caracteres). */
export const siteSlogan = 'Não criamos artes, resolvemos problemas';

export const siteDescription: Copy = {
  text: 'Não criamos artes, resolvemos problemas. A 4PLAIN é um estúdio criativo e tecnológico: design e comunicação para negócios que precisam ser percebidos pelo seu valor.',
  source: 'usuário',
};

export const siteLang = 'pt-BR';

/**
 * Prefixo de caminho quando o site fica numa subpasta (GitHub Pages de projeto: `/4plain-digital-playground`). Vazio na Vercel, em domínio próprio e no dev.
 * Vem de `NEXT_PUBLIC_BASE_PATH` (o mesmo valor vai para o `basePath` do Next). Use `withBase` em todo caminho absoluto escrito à mão (imagens do `public/`, ícone do manifesto).
 */
export const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/[/]+$/, '');
export const withBase = (path: string) => `${basePath}${path}`;

/**
 * URL pública do site. `NEXT_PUBLIC_SITE_URL` manda (domínio próprio). Sem ela, na Vercel vale o domínio de produção do projeto
 * (`VERCEL_PROJECT_PRODUCTION_URL`, sem protocolo, definido pela própria Vercel): o canonical, o sitemap e a imagem OG funcionam
 * sem configurar nada e passam ao domínio novo quando ele vira o principal. Localmente, sem nenhuma das duas, fica `undefined`.
 */
export function getSiteUrl(env: NodeJS.ProcessEnv = process.env): string | undefined {
  const explicit = env.NEXT_PUBLIC_SITE_URL?.trim();
  const vercel = env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  const raw = explicit || (vercel ? `https://${vercel.replace(/^https?:\/\//, '')}` : '');
  if (!raw) return undefined;
  try {
    // origem + prefixo do site (canonical, sitemap e OG ficam certos também numa subpasta)
    return new URL(raw).origin + (env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/[/]+$/, '');
  } catch {
    return undefined;
  }
}
