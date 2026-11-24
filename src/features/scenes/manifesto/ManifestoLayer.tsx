import { manifesto } from '@/data/content.pt-br';
import type { LensMode } from '@/features/lens/types';
import { splitWords } from './progress';
import styles from './manifesto.module.css';

const words = splitWords(manifesto.text.text, manifesto.emphasis);

/**
 * Manifesto, uma camada (RevealScope renderiza duas). Plano: palavras com `--lit` (0..1, escrita pelo scroll) que
 * acendem uma sobreposição `::after`; revelado: tudo aceso (leitura antecipada dentro da lente), sem rolagem nem trilho.
 */
export function ManifestoLayer({ mode }: { mode: LensMode }) {
  const plain = mode === 'plain';
  return (
    <div className={styles.layer}>
      <div className={styles.stage}>
        <div className={styles.grid} />
        <p className={styles.text} {...(plain ? { 'data-lens-target': 'text' } : {})}>
          {words.map((w, i) => (
            <span key={i}>
              {plain ? (
                <span className={styles.word} data-w data-text={w.text} {...(w.emphasis ? { 'data-emph': '' } : {})}>
                  {w.text}
                </span>
              ) : (
                w.text
              )}
              {i < words.length - 1 ? ' ' : null}
            </span>
          ))}
        </p>
        {plain ? (
          <>
            <div className={styles.rail} aria-hidden="true">
              <span className={styles.railFill} />
            </div>
            <p className={`${styles.hint} ${styles.hintD}`}>{manifesto.hintDesktop.text}</p>
            <p className={`label ${styles.hint} ${styles.hintM}`}>{manifesto.hintMobile.text}</p>
          </>
        ) : null}
      </div>
    </div>
  );
}
