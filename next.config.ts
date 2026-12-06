import type { NextConfig } from 'next';

/**
 * Build normal (Vercel, dev): servidor Next com cache longo nas imagens de /works.
 * Build estático (`STATIC_EXPORT=1`, GitHub Pages): exporta HTML para `out/`. Não há servidor, então sem `headers()` e sem otimizador de imagens
 * (as imagens de /works já são webp otimizados). `NEXT_PUBLIC_BASE_PATH` coloca o site numa subpasta (Pages de projeto) e vem vazio em domínio próprio.
 */
const staticExport = process.env.STATIC_EXPORT === '1';
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/[/]+$/, '');

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  allowedDevOrigins: ['127.0.0.1'],
  images: { formats: ['image/avif', 'image/webp'], ...(staticExport ? { unoptimized: true } : {}) },
  ...(basePath ? { basePath } : {}),
  ...(staticExport
    ? { output: 'export' as const }
    : {
        async headers() {
          return [{ source: '/works/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=86400' }] }];
        },
      }),
};

export default config;
