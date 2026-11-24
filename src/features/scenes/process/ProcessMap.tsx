import { processStages, processUi } from '@/data/process';
import styles from './process.module.css';

/**
 * Mapa "4 etapas, 7 fases" (Figma 240:412). Sem lente. A nota "Premissa a confirmar" do quadro do Figma é um aviso interno
 * e NÃO entra na página (ver docs/21 e docs/22: a premissa das 7 fases precisa de confirmação do usuário).
 */
export function ProcessMap() {
  return (
    <section id="processo-mapa" className={styles.map} aria-labelledby="processo-mapa-titulo">
      <div className={styles.mapStage}>
        <div className={styles.mapGrid} />
        <h2 id="processo-mapa-titulo" className={styles.mapTitle}>
          {processUi.mapTitle.text}
        </h2>
        <p className={styles.mapLead}>{processUi.mapLead.text}</p>
        {processStages.map((s) => (
          <article key={s.index} className={styles.mapCol} data-i={s.index}>
            <i className={styles.mapTop} />
            <p className={`label ${styles.mapEyebrow}`}>{processUi.stageLabel(s.index).text}</p>
            <h3 className={styles.mapName}>{s.name}</h3>
            <ul className={styles.mapRows}>
              {s.substeps.map((b) => (
                <li key={b.code} className={styles.mapRow}>
                  <span className={`label ${styles.subCode}`}>{b.code}</span>
                  <span className={styles.mapRowName}>{b.name}</span>
                  <span className={styles.mapRowNote}>{b.note}</span>
                </li>
              ))}
            </ul>
            <p className={styles.mapGate}>
              <i className={styles.gateBox} />
              <span>{s.approval}</span>
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
