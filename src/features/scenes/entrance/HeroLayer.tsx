import { hero } from '@/data/content.pt-br';
import { SiteNav } from '@/features/nav/SiteNav';
import type { LensMode } from '@/features/lens/types';
import { WaveWord } from './WaveWord';
import styles from './hero.module.css';

/**
 * Hero A v2 (Figma 245:383). Renderizado duas vezes (RevealScope): camada plana e camada revelada.
 * Mesma árvore e mesma geometria; só muda o modo (tokens) e o que é interativo.
 * O campo de ondas e a frase/assinatura à esquerda foram retirados (texto novo a definir); os dados seguem em content.pt-br.ts.
 * A régua de baixo saiu: a onda de fechamento (HeroWave) ocupa essa faixa.
 */
export function HeroLayer({ mode }: { mode: LensMode }) {
  const plain = mode === 'plain';
  return (
    <div className={styles.layer}>
      <div className={`${styles.rule} ${styles.ruleTop}`} />
      <div className={styles.stage}>
        <div className={styles.grid} />
        <SiteNav interactive={plain} />
        <WaveWord mode={mode} />
        <p className={styles.descriptor} data-hero-desc>{hero.descriptor.text}</p>
      </div>
    </div>
  );
}
