import Link from 'next/link';
import { connection } from '@/data/content.pt-br';
import { privacy } from '@/data/privacy.pt-br';
import type { ContactChannel } from '@/data/contact';
import type { LensMode } from '@/features/lens/types';
import { EmailButton } from './EmailButton';
import styles from './connection.module.css';

function Icon({ id }: { id: 'whatsapp' | 'instagram' | 'email' | 'arrow' | 'up' }) {
  return (
    <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {id === 'whatsapp' ? (
        <>
          <path d="M12 3.2a8.8 8.8 0 0 0-7.6 13.2L3.2 20.8l4.5-1.2A8.8 8.8 0 1 0 12 3.2z" />
          <path className={styles.fill} d="M9.2 8.2c.3 2.7 3 5.4 5.8 5.8l1.3-1.3-1.9-1-1 .8c-.8-.3-1.7-1.2-2.1-2.1l.8-1-1-1.9z" />
        </>
      ) : id === 'instagram' ? (
        <>
          <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle className={styles.fill} cx="17" cy="7" r="1.1" />
        </>
      ) : id === 'email' ? (
        <>
          <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
          <path d="m3.5 7.5 8.5 6.2 8.5-6.2" />
        </>
      ) : id === 'arrow' ? (
        <path d="M5 12h14M13 6l6 6-6 6" />
      ) : (
        <path d="M12 19V5M6 11l6-6 6 6" />
      )}
    </svg>
  );
}

function Cta({ channel }: { channel: ContactChannel }) {
  const wa = channel.id === 'whatsapp';
  const title = wa ? connection.ctaWhatsapp.text : connection.ctaEmail.text;
  const note = (
    <>
      <span className={styles.noteD}>{wa ? connection.ctaWhatsappNote.text : connection.ctaEmailNote.text}</span>
      <span className={styles.noteM}>{wa ? connection.ctaWhatsappNoteMobile.text : connection.ctaEmailNoteMobile.text}</span>
    </>
  );
  const body = (
    <>
      <span className={styles.badge}>
        <Icon id="arrow" />
      </span>
      <span className={styles.ctaText}>
        <strong className={styles.ctaTitle}>{title}</strong>
        <span className={styles.ctaNote}>{note}</span>
      </span>
    </>
  );
  return wa ? (
    <a className={styles.cta} data-cta data-lens-hide href={channel.href} target="_blank" rel="noopener noreferrer">
      {body}
    </a>
  ) : (
    <EmailButton user={channel.user ?? ''} domain={channel.domain ?? ''} className={styles.cta} cta label={connection.channelLabels.email}>
      {body}
    </EmailButton>
  );
}

/**
 * Camada da Connection (Figma 217:128 / mobile 219:313). Plano: texto, CTA e canais reais (só os configurados); revelado: só a frase e o apoio
 * (a lente é escura, texto claro). Nenhum dado de contato é inventado: sem canal não há botão.
 */
export function ConnectionLayer({ mode, channels }: { mode: LensMode; channels: readonly ContactChannel[] }) {
  const plain = mode === 'plain';
  const primary = channels.find((c) => c.id === 'whatsapp') ?? channels.find((c) => c.id === 'email');
  const icons = channels;
  return (
    <div className={styles.layer} data-mode={mode}>
      <div className={styles.stage}>
        <h2 className={styles.headline} id={plain ? 'contato-titulo' : undefined}>
          {connection.headline.text}
        </h2>
        <p className={styles.lead}>{connection.lead.text}</p>

        {plain ? (
          <>
            {primary ? <Cta channel={primary} /> : null}
            {icons.length ? (
              <ul className={styles.channels}>
                {icons.map((c) => (
                  <li key={c.id} className={styles.channel} data-lens-hide>
                    {c.id === 'email' ? (
                      <EmailButton user={c.user ?? ''} domain={c.domain ?? ''} className={styles.iconBtn} label={connection.channelLabels.email}>
                        <Icon id="email" />
                      </EmailButton>
                    ) : (
                      <a className={styles.iconBtn} href={c.href} target="_blank" rel="noopener noreferrer" aria-label={connection.channelLabels[c.id]}>
                        <Icon id={c.id} />
                      </a>
                    )}
                    {c.id === 'instagram' && c.handle ? <span className={styles.handle}>@{c.handle}</span> : null}
                  </li>
                ))}
              </ul>
            ) : null}
            <div className={styles.footRule} />
            <p className={`${styles.foot} label`}>{connection.footer.text}</p>
            <div className={styles.footLinks}>
              <Link className={`label ${styles.legal}`} href="/privacidade" prefetch={false} data-lens-hide>
                {privacy.footerLink}
              </Link>
              <a className={`label ${styles.top}`} href="#topo" data-lens-hide>
                {connection.backToTop.text}
                <Icon id="up" />
              </a>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
