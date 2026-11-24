import { contactEnv, getContactChannels } from '@/data/contact';
import { RevealScope } from '@/features/lens/RevealScope';
import { LensController } from '@/features/lens/LensController';
import { ConnectionLayer } from './ConnectionLayer';
import { ConnectionScrub } from './ConnectionScrub';
import { CtaMagnet } from './CtaMagnet';
import styles from './connection.module.css';

/** Contornos da onda do Figma (217:128): a base lime-800 e a "cena anterior" (preta), em viewBox 1440 × 208 / 176. */
const WAVE_BASE = 'M 0 0 L 1440 0 L 1440 150 C 1250 215 1080 225 890 180 C 700 135 520 105 330 145 C 190 175 90 170 0 140 L 0 0 Z';
const WAVE_PREV = 'M 0 0 L 1440 0 L 1440 118 C 1250 183 1080 193 890 148 C 700 103 520 73 330 113 C 190 143 90 138 0 108 L 0 0 Z';

/**
 * M7 Connection (Figma 217:128 / 219:313, transição G4 228:1131). Página lime com a onda no topo; a lente é invertida (escura, texto claro).
 * O fundo lime sobe com a rolagem (translateY, scrub, sem pin) e "inverte a página"; sem JS ou com movimento reduzido ele já nasce no lugar.
 * Canais de contato só das variáveis de ambiente (docs/01 §7); em CI/Vercel, sem nenhum canal o build falha.
 */
export function Connection() {
  const channels = getContactChannels(contactEnv());
  if (channels.length === 0 && process.env.NODE_ENV === 'production' && (process.env.CI || process.env.VERCEL)) {
    throw new Error('Nenhum canal de contato válido: configure NEXT_PUBLIC_WHATSAPP_NUMBER, NEXT_PUBLIC_CONTACT_EMAIL ou NEXT_PUBLIC_INSTAGRAM_HANDLE (docs/01 §7).');
  }
  return (
    <section id="contato" className={styles.section} aria-labelledby="contato-titulo">
      <div className={styles.limeBg} data-lime aria-hidden="true">
        <svg className={styles.wave} viewBox="0 0 1440 208" preserveAspectRatio="none" focusable="false">
          <path d={WAVE_BASE} className={styles.waveBase} />
          <path d={WAVE_PREV} className={styles.wavePrev} />
        </svg>
      </div>
      <RevealScope scene="connection" lensD={300} className={styles.scope} render={(mode) => <ConnectionLayer mode={mode} channels={channels} />}>
        <LensController scene="connection" />
      </RevealScope>
      <ConnectionScrub sectionId="contato" />
      <CtaMagnet sectionId="contato" />
    </section>
  );
}
