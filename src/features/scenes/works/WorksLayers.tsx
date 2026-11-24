import { SiteNav } from '@/features/nav/SiteNav';
import type { LensMode } from '@/features/lens/types';
import { indexMeta, works, worksUi, workHref, workId, type Work } from '@/data/works';
import { WorkMock } from './WorkMock';
import styles from './works.module.css';

/** Camada do índice (Figma 216:128 / mobile 221:352). Plano: âncoras reais; revelado: cópia decorativa com o mock da obra ativa. */
export function WorksIndexLayer({ mode }: { mode: LensMode }) {
  const plain = mode === 'plain';
  return (
    <div className={styles.layer}>
      <div className={styles.stage}>
        <SiteNav interactive={plain} secondary />
        <ul className={styles.list} {...(plain ? { 'aria-label': worksUi.indexLabel.text } : {})}>
          {works.map((w, i) => (
            <li key={w.slug} className={styles.band} data-slug={w.slug} {...(plain ? { 'data-work-row': '', 'data-lens-target': 'row' } : {})} style={{ '--i': i } as React.CSSProperties}>
              {plain ? (
                <a className={styles.bandLink} href={workHref(w)} data-work-link data-slug={w.slug}>
                  <span className={styles.title} data-text={w.title}>
                    {w.title}
                  </span>
                  <span className={`label ${styles.meta}`}>{indexMeta(w)}</span>
                </a>
              ) : (
                <span className={styles.bandLink}>
                  <span className={`${styles.title} ${styles.titleSolid}`}>{w.title}</span>
                  <span className={`label ${styles.meta}`}>{indexMeta(w)}</span>
                </span>
              )}
            </li>
          ))}
        </ul>
        {plain ? null : works.map((w) => <WorkMock key={w.slug} slug={w.slug} mode="revealed" className={styles.idxMock} />)}
        <div className={styles.idxRuleB} />
        <p className={`${styles.idxNote} ${styles.idxNoteD}`}>{worksUi.indexNoteDesktop.text}</p>
        <p className={`label ${styles.idxNote} ${styles.idxNoteM}`}>{worksUi.indexNoteMobile.text}</p>
      </div>
    </div>
  );
}

function Arrow({ dir }: { dir: 'left' | 'right' }) {
  return (
    <svg className={styles.dIcon} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      {dir === 'left' ? <path d="M14 8H2M7 3 2 8l5 5" /> : <path d="M2 8h12M9 3l5 5-5 5" />}
    </svg>
  );
}

function Spec({ w }: { w: Work }) {
  const rows: Array<[keyof typeof worksUi.labels, string, string]> = [
    ['nature', w.nature, w.nature],
    ['year', w.year, w.year],
    ['scope', w.scope, w.scope],
    ['status', w.status, w.mobile.status],
  ];
  return (
    <dl className={styles.spec}>
      {rows.map(([k, d, m]) => (
        <div key={k} className={styles.row} data-row={k}>
          <dt className="label">{worksUi.labels[k].text}</dt>
          <dd>
            {d === m ? (
              d
            ) : (
              <>
                <span className={styles.vD}>{d}</span>
                <span className={styles.vM}>{m}</span>
              </>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function WorkDetail({ w, i, mode }: { w: Work; i: number; mode: LensMode }) {
  const plain = mode === 'plain';
  const next = works[i + 1];
  const nextLabel = next ? `${worksUi.nextPrefix.text} ${next.title}` : '';
  return (
    <article
      className={styles.detail}
      data-slug={w.slug}
      data-mode={mode}
      {...(plain ? { id: workId(w), 'aria-labelledby': `${workId(w)}-titulo` } : {})}
    >
      <div className={styles.layer}>
        <div className={styles.stage}>
          <div className={styles.dRule} />
          <div className={styles.dHead}>
            {plain ? (
              <button type="button" className={`label ${styles.dBack}`} data-works-back aria-label={worksUi.backLabel.text}>
                <Arrow dir="left" />
                {worksUi.back.text}
              </button>
            ) : (
              <span className={`label ${styles.dBack}`}>
                <Arrow dir="left" />
                {worksUi.back.text}
              </span>
            )}
            <p className={`label ${styles.dCount}`}>
              {i + 1} / {works.length}
            </p>
            {next ? (
              plain ? (
                <button type="button" className={`label ${styles.dNext}`} data-works-next={next.slug}>
                  {nextLabel}
                  <Arrow dir="right" />
                </button>
              ) : (
                <span className={`label ${styles.dNext}`}>
                  {nextLabel}
                  <Arrow dir="right" />
                </span>
              )
            ) : null}
          </div>

          <h2 className={styles.dTitle} {...(plain ? { id: `${workId(w)}-titulo`, tabIndex: -1, 'data-work-title': '' } : {})}>
            <span className={styles.tD}>
              {w.titleLines.map((l, k) => (
                <span key={k} style={{ display: 'block' }}>
                  {l}
                </span>
              ))}
            </span>
            <span className={styles.tM}>
              {w.titleLinesMobile.map((l, k) => (
                <span key={k} style={{ display: 'block' }}>
                  {l}
                </span>
              ))}
            </span>
          </h2>

          <WorkMock slug={w.slug} mode={mode} className={styles.dMock} />
          {w.slug === 'personal-trainer' ? <WorkMock slug={w.slug} mode={mode} kind="phone" className={styles.dMockPhone} /> : null}

          <div className={styles.dCol}>
            <p className={`label ${styles.metaLine}`}>
              {w.nature} · {w.year}
            </p>
            <Spec w={w} />
            <p className={styles.desc}>
              {w.description === w.mobile.description ? (
                w.description
              ) : (
                <>
                  <span className={styles.vD}>{w.description}</span>
                  <span className={styles.vM}>{w.mobile.description}</span>
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}

/** Camada das 4 obras (uma por vez visível; o controlador troca `data-open` no <section>). */
export function WorkDetailLayer({ mode }: { mode: LensMode }) {
  return (
    <>
      {works.map((w, i) => (
        <WorkDetail key={w.slug} w={w} i={i} mode={mode} />
      ))}
    </>
  );
}
