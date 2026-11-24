import { worksUi } from '@/data/works';
import { RevealScope } from '@/features/lens/RevealScope';
import { LensController } from '@/features/lens/LensController';
import { WorkDetailLayer, WorksIndexLayer } from './WorksLayers';
import { WorksController } from './WorksController';
import styles from './works.module.css';

/**
 * M4 Works. Índice com lente (a lente mostra o mock da obra sob o ponteiro) e 4 páginas de obra que abrem em círculo.
 * Duas cenas de lente independentes: `works` (índice) e `work-detail` (obra aberta).
 */
export function Works() {
  return (
    <section id="trabalhos" className={styles.section} aria-label={worksUi.sectionLabel.text}>
      <div className={styles.indexWrap} data-works-index>
        <RevealScope scene="works" lensD={300} lensHoverD={110} className={styles.scope} render={(mode) => <WorksIndexLayer mode={mode} />}>
          <LensController scene="works" />
        </RevealScope>
      </div>
      <div className={styles.detailWrap} data-works-detail>
        <RevealScope scene="work-detail" lensD={300} className={styles.scope} render={(mode) => <WorkDetailLayer mode={mode} />}>
          <LensController scene="work-detail" />
        </RevealScope>
      </div>
      <WorksController sectionId="trabalhos" />
    </section>
  );
}
