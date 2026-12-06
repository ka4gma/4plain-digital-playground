import { SiteNav } from '@/features/nav/SiteNav';
import type { LensMode } from '@/features/lens/types';
import { processStages, processUi, type ProcessStage } from '@/data/process';
import { ProcessMotif } from './ProcessMotif';
import styles from './process.module.css';

const names = processStages.map((s) => s.name);
const NAME_SHORT: Record<number, string> = { 1: 'Diagnosticar', 2: 'Direcionar', 3: 'Construir', 4: 'Refinar e entregar' };

function Frame({ s, mode }: { s: ProcessStage; mode: LensMode }) {
  const plain = mode === 'plain';
  const id = `processo-etapa-${s.index}`;
  return (
    <div className={styles.frame} data-i={s.index}>
      <div className={styles.grid} />
      <div className={`${styles.rule} ${styles.ruleT}`} />
      <div className={`${styles.rule} ${styles.ruleB}`} />

      <p className={`label ${styles.eyebrow}`}>{processUi.eyebrow(s.index).text}</p>
      <h2 className={styles.title} {...(plain ? { id } : {})}>
        {s.nameLines.map((l, k) => (
          <span key={l} style={{ display: 'block' }}>
            {k > 0 ? ' ' : null}
            {l}
          </span>
        ))}
      </h2>
      <p className={styles.lead}>
        <span className={styles.vD}>{s.lead}</span>
        <span className={styles.vM}>{s.leadMobile}</span>
      </p>
      <p className={`label ${styles.recLabel}`}>{processUi.receivesLabel.text}</p>
      <p className={styles.receives}>
        <span className={styles.vD}>{s.receives}</span>
        <span className={styles.vM}>{s.receivesMobile}</span>
      </p>
      <p className={styles.gate}>
        <i className={styles.gateBox} />
        <span className={styles.gateText}>{s.approval}</span>
      </p>
      <p className={`label ${styles.subLabel}`}>{processUi.substepsLabel.text}</p>
      <ul className={styles.subs}>
        {s.substeps.map((b, k) => (
          <li key={b.code} className={styles.sub} style={{ '--k': k } as React.CSSProperties}>
            <span className={`label ${styles.subCode}`}>{b.code}</span>
            <span className={styles.subName}>{b.name}</span>
            <span className={styles.subNote}>{b.note}</span>
          </li>
        ))}
      </ul>
      <p className={`label ${styles.subsM}`}>{s.substeps.map((b) => `${b.code} ${b.name}`).join(' · ')}</p>

      <div className={styles.motifBox}>
        <ProcessMotif level={plain ? s.index : 4} panel={!plain} />
      </div>

      <div className={styles.progress} {...(plain ? { role: 'img', 'aria-label': `${processUi.progressLabel.text}: etapa ${s.index} de 4` } : {})}>
        {names.map((_, k) => (
          <span key={k} className={styles.track} data-on={k < s.index ? '' : undefined} data-cur={k === s.index - 1 ? '' : undefined}>
            <i className={styles.trackBar} />
            <span className={`label ${styles.trackLabel}`}>{NAME_SHORT[k + 1]}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/** Camada do Process (Figma 217:176 e mobile 221:390): 4 quadros, um por etapa; o controlador troca `data-step` no <section>. */
export function ProcessLayer({ mode }: { mode: LensMode }) {
  const plain = mode === 'plain';
  return (
    <div className={styles.layer}>
      <div className={styles.stage}>
        <SiteNav interactive={plain} current="#processo" secondary />
        <div className={styles.frames}>
          {processStages.map((s) => (
            <Frame key={s.index} s={s} mode={mode} />
          ))}
        </div>
        {/* Motivo vivo (só com rolagem ligada): segue a etapa; na lente fica no acabamento final. */}
        <div className={styles.liveBox}>{plain ? <ProcessMotif live /> : <ProcessMotif level={4} panel />}</div>
      </div>
    </div>
  );
}
