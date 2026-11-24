import { a11y } from '@/data/content.pt-br';
import { RevealScope } from '@/features/lens/RevealScope';
import { LensController } from '@/features/lens/LensController';
import { ManifestoLayer } from './ManifestoLayer';
import { ManifestoScrub } from './ManifestoScrub';
import styles from './manifesto.module.css';

/**
 * M3 Manifesto (Figma 213:120 / 213:149 / 213:160 e 219:256 / 219:277): texto em tela cheia que acende palavra a palavra
 * com a rolagem (pin). A lente é a "leitura antecipada": dentro dela o texto já aparece aceso (camada revelada).
 */
export function Manifesto() {
  return (
    <section id="manifesto" className={styles.pin} aria-label={a11y.manifestoLabel.text}>
      <div className={styles.sticky}>
        <RevealScope scene="manifesto" className={styles.scope} render={(mode) => <ManifestoLayer mode={mode} />}>
          <LensController scene="manifesto" />
        </RevealScope>
      </div>
      <ManifestoScrub sectionId="manifesto" />
    </section>
  );
}
