import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/data/site';

/** Uma página só. Sem NEXT_PUBLIC_SITE_URL não há URL absoluta confiável: o sitemap fica vazio (nada inventado). */
export default function sitemap(): MetadataRoute.Sitemap {
  const url = getSiteUrl();
  return url ? [{ url, changeFrequency: 'monthly', priority: 1 }] : [];
}
