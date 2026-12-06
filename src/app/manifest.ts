import type { MetadataRoute } from 'next';
import { basePath, siteDescription, siteLang, siteName, withBase } from '@/data/site';

export const dynamic = 'force-static';
/** Manifesto web: nome, cores da marca e o ícone 4P (gerado em /icon.png). Sem URL absoluta, nada inventado. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: siteName,
    short_name: '4PLAIN',
    description: siteDescription.text,
    lang: siteLang,
    start_url: `${basePath}/`,
    display: 'browser',
    background_color: '#050505',
    theme_color: '#050505',
    icons: [{ src: withBase('/icon.png'), sizes: '64x64', type: 'image/png' }],
  };
}
