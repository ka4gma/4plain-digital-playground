import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/data/site';

export const dynamic = 'force-static';
/** Home + política de privacidade. Sem URL pública (NEXT_PUBLIC_SITE_URL ou domínio de produção da Vercel) não há URL absoluta confiável: o sitemap fica vazio (nada inventado). */
export default function sitemap(): MetadataRoute.Sitemap {
  const url = getSiteUrl();
  return url
    ? [
        { url, changeFrequency: 'monthly', priority: 1 },
        { url: `${url}/privacidade`, changeFrequency: 'yearly', priority: 0.3 },
      ]
    : [];
}
