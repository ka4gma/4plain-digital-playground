import type { Metadata } from 'next';
import Link from 'next/link';
import { contactEnv, getContactChannels } from '@/data/contact';
import { privacy } from '@/data/privacy.pt-br';
import { EmailButton } from '@/features/scenes/connection/EmailButton';
import styles from './privacy.module.css';

export const metadata: Metadata = {
  title: privacy.title,
  description: 'Como o site da 4PLAIN Studio trata dados pessoais: sem cookies, sem formulários e sem ferramentas de análise.',
  alternates: { canonical: '/privacidade' },
  robots: { index: true, follow: true },
};

/** Razão social e CNPJ só aparecem se configurados (nada inventado). */
function legalLine(): string | null {
  const name = process.env.NEXT_PUBLIC_LEGAL_NAME?.trim();
  const id = process.env.NEXT_PUBLIC_LEGAL_ID?.trim();
  if (!name && !id) return null;
  return [name, id ? `CNPJ/CPF ${id}` : null].filter(Boolean).join(' · ');
}

export default function PrivacyPage() {
  const channels = getContactChannels(contactEnv());
  const legal = legalLine();
  return (
    <main id="conteudo" className={styles.page}>
      <div className={styles.wrap}>
        <Link className={styles.back} href="/">
          <span aria-hidden="true">←</span> {privacy.back}
        </Link>
        <h1 className={styles.title}>{privacy.title}</h1>
        <p className={styles.updated}>{privacy.updated}</p>
        <p className={styles.intro}>{privacy.intro}</p>

        {privacy.sections.map((s) => (
          <section key={s.id} className={styles.section} aria-labelledby={`p-${s.id}`}>
            <h2 className={styles.h2} id={`p-${s.id}`}>
              {s.title}
            </h2>
            {s.body.map((t) => (
              <p key={t} className={styles.p}>
                {t}
              </p>
            ))}
            {s.id === 'controlador' && legal ? <p className={styles.legal}>{legal}</p> : null}
            {s.id === 'direitos' && channels.length ? (
              <div className={styles.channels} role="group" aria-label={privacy.contactTitle}>
                {channels.map((c) =>
                  c.id === 'email' ? (
                    <EmailButton key={c.id} user={c.user ?? ''} domain={c.domain ?? ''} className={styles.channel} label={c.label}>
                      {c.label}
                    </EmailButton>
                  ) : (
                    <a key={c.id} className={styles.channel} href={c.href} target="_blank" rel="noopener noreferrer">
                      {c.label}
                    </a>
                  ),
                )}
              </div>
            ) : null}
          </section>
        ))}
      </div>
    </main>
  );
}
