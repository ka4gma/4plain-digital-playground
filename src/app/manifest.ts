import type { MetadataRoute } from 'next';
import { siteDescription, siteLang, siteName } from '@/data/site';

/** Manifesto web: nome, cores da marca e o ícone 4P (gerado em /icon). Sem URL absoluta, nada inventado. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: siteName,
    short_name: '4PLAIN',
    description: siteDescription.text,
    lang: siteLang,
    start_url: '/',
    display: 'browser',
    background_color: '#050505',
    theme_color: '#050505',
    icons: [{ src: '/icon', sizes: '64x64', type: 'image/png' }],
  };
}
