import { hero } from '@/data/content.pt-br';
import type { LensMode } from '@/features/lens/types';
import styles from './hero.module.css';

/**
 * Palavra-cena. Plano: um único nó, contorno, linha de base reta (h1).
 * Revelado: uma letra por <span>; o controlador define --dy/--rot com a onda da marca.
 */
export function WaveWord({ mode }: { mode: LensMode }) {
  const word = hero.wordmark.text;
  if (mode === 'plain') {
    return (
      <h1 id="entrance-title" className={`${styles.word} ${styles.wordPlain}`} data-lens-target="word">
        {word}
      </h1>
    );
  }
  return (
    <div className={`${styles.word} ${styles.wordRevealed}`} data-wave-word>
      {Array.from(word).map((ch, i) => (
        <span key={i} className={styles.letter} data-wave-letter>
          {ch}
        </span>
      ))}
    </div>
  );
}
