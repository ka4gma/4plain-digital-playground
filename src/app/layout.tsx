import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { MotionProvider } from '@/motion/MotionProvider';
import { siteDescription, siteLang, siteName, siteTitle, getSiteUrl, withBase } from '@/data/site';
import { a11y } from '@/data/content.pt-br';
import './globals.css';

const anton = localFont({
  src: '../fonts/anton-latin-400-normal.woff2',
  weight: '400',
  style: 'normal',
  display: 'swap',
  variable: '--font-anton',
});

const poppins = localFont({
  src: [
    { path: '../fonts/poppins-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/poppins-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: '../fonts/poppins-latin-600-normal.woff2', weight: '600', style: 'normal' },
  ],
  display: 'swap',
  variable: '--font-poppins',
});

const siteUrl = getSiteUrl();
/** Ícone e imagem de compartilhamento são rotas com extensão (.png): a Pages serve pelo tipo do arquivo, e as URLs absolutas já levam o prefixo do site. */
const iconUrl = siteUrl ? `${siteUrl}/icon.png` : withBase('/icon.png');
const ogUrl = siteUrl ? `${siteUrl}/og.png` : withBase('/og.png');

export const metadata: Metadata = {
  title: { default: siteTitle, template: `%s | ${siteName}` },
  description: siteDescription.text,
  applicationName: siteName,
  authors: [{ name: siteName }],
  creator: siteName,
  publisher: siteName,
  category: 'design',
  formatDetection: { telephone: false, email: false, address: false },
  ...(siteUrl ? { metadataBase: new URL(siteUrl), alternates: { canonical: '/' } } : {}),
  icons: { icon: [{ url: iconUrl, type: 'image/png', sizes: '64x64' }] },
  openGraph: {
    title: siteTitle,
    description: siteDescription.text,
    siteName,
    locale: 'pt_BR',
    type: 'website',
    images: [{ url: ogUrl, width: 1200, height: 630, alt: `${siteName}: estúdio criativo e tecnológico` }],
    ...(siteUrl ? { url: '/' } : {}),
  },
  twitter: { card: 'summary_large_image', title: siteTitle, description: siteDescription.text, images: [ogUrl] },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
  },
};

export const viewport: Viewport = {
  themeColor: '#050505',
  colorScheme: 'dark',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang={siteLang} className={`${anton.variable} ${poppins.variable}`}>
      <body>
        <a className="skip-link" href="#conteudo">
          {a11y.skipLink.text}
        </a>
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
