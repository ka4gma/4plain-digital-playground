import { Entrance } from '@/features/scenes/entrance/Entrance';
import { Manifesto } from '@/features/scenes/manifesto/Manifesto';
import { Works } from '@/features/scenes/works/Works';
import { Process } from '@/features/scenes/process/Process';
import { Capabilities } from '@/features/scenes/capabilities/Capabilities';
import { Connection } from '@/features/scenes/connection/Connection';
import { getSiteUrl, siteDescription, siteLang, siteName, siteSlogan } from '@/data/site';
import { contactEnv, getContactChannels } from '@/data/contact';
import { PageTexture } from '@/features/halftone/PageTexture';
import { PageNavigation } from '@/features/nav/PageNavigation';
import { HeaderWaves } from '@/features/nav/HeaderWaves';
import { Preloader } from '@/features/preloader/Preloader';

/** "<" vira o escape JSON de 6 caracteres, para o JSON nunca fechar a tag <script>. */
const ESC_LT = String.fromCharCode(92) + 'u003c';

/**
 * Dados estruturados (Organization + WebSite): só o que existe no site. A URL entra apenas com NEXT_PUBLIC_SITE_URL; `sameAs` só com o Instagram
 * configurado. Telefone e e-mail ficam de fora de propósito (não vão para o HTML como texto). Nada inventado.
 */
function jsonLd() {
  const url = getSiteUrl();
  const instagram = getContactChannels(contactEnv()).find((c) => c.id === 'instagram')?.href;
  const org = {
    '@type': 'Organization',
    '@id': url ? `${url}/#organization` : '#organization',
    name: siteName,
    slogan: siteSlogan,
    description: siteDescription.text,
    ...(url ? { url } : {}),
    ...(instagram ? { sameAs: [instagram] } : {}),
  };
  const site = { '@type': 'WebSite', name: siteName, inLanguage: siteLang, description: siteDescription.text, publisher: { '@id': org['@id'] }, ...(url ? { url } : {}) };
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': [org, site] }).replaceAll('<', ESC_LT);
}

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd() }} />
      <Preloader />
      <PageTexture />
      <PageNavigation />
      <HeaderWaves />
      <main id="conteudo">
        <Entrance />
        <Manifesto />
        <Works />
        <Process />
        <Capabilities />
        <Connection />
      </main>
    </>
  );
}
