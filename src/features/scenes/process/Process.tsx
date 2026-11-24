import { processUi } from '@/data/process';
import { RevealScope } from '@/features/lens/RevealScope';
import { LensController } from '@/features/lens/LensController';
import { ProcessLayer } from './ProcessLayers';
import { ProcessMap } from './ProcessMap';
import { ProcessScrub } from './ProcessScrub';
import styles from './process.module.css';

/**
 * M5 Process. Cena presa (sticky) com 4 quadros, um por etapa, que se alternam com a rolagem; a lente é a "prévia do resultado"
 * (dentro dela o motivo já aparece no acabamento final). Depois, o mapa 4 etapas × 7 fases.
 * Sem JS ou com movimento reduzido: os 4 quadros ficam empilhados, sem pin.
 */
export function Process() {
  return (
    <>
      <section id="processo" className={styles.pin} aria-label={processUi.sectionLabel.text}>
        <div className={styles.sticky}>
          <RevealScope scene="process" lensD={240} className={styles.scope} render={(mode) => <ProcessLayer mode={mode} />}>
            <LensController scene="process" />
          </RevealScope>
        </div>
        <ProcessScrub sectionId="processo" />
      </section>
      <ProcessMap />
    </>
  );
}
