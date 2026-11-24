import { SYMBOL_HEIGHT, SYMBOL_PATH, SYMBOL_WIDTH } from '@/features/scenes/entrance/symbol';
import styles from './motif.module.css';

/**
 * Motivo de fidelidade (Figma "composição · nível 1..4", 640 × 640): a mesma página em quatro graus de acabamento.
 * 1 = pontos e achados, 2 = contornos e amostras de cor, 3 = blocos cheios, 4 = acabamento (destaque lime e marcas).
 * Posições em % da caixa de 640 (o mobile é a mesma composição em 320). Decorativo: `aria-hidden`.
 * A foto do Figma (retrato pessoal) é substituída por uma silhueta neutra (decisão: sem fotografia de origem não verificada).
 */
export type MotifLevel = 1 | 2 | 3 | 4;

// [id, x, y, w, h] na caixa de 640
const BOXES: ReadonlyArray<readonly [string, number, number, number, number]> = [
  ['logo', 24, 18, 56, 28],
  ['n1', 360, 26, 60, 12],
  ['n2', 440, 26, 60, 12],
  ['n3', 520, 26, 60, 12],
  ['h1', 32, 112, 380, 30],
  ['h2', 32, 154, 320, 30],
  ['h3', 32, 196, 260, 30],
  ['p1', 32, 252, 300, 10],
  ['p2', 32, 272, 280, 10],
  ['p3', 32, 292, 240, 10],
  ['cta', 32, 336, 180, 48],
  ['img', 440, 100, 176, 284],
  ['b1', 32, 430, 176, 150],
  ['b2', 232, 430, 176, 150],
  ['b3', 432, 430, 176, 150],
];

const pct = (v: number) => `${((v / 640) * 100).toFixed(3)}%`;
const pos = (x: number, y: number, w: number, h: number, d = 0): React.CSSProperties => ({ left: pct(x), top: pct(y), width: pct(w), height: pct(h), '--d': d }) as React.CSSProperties;

function Silhouette() {
  return (
    <svg className={styles.sil} viewBox="0 0 100 100" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMax meet">
      <circle cx="50" cy="34" r="17" />
      <path d="M10 100c0-27 17-42 40-42s40 15 40 42z" />
    </svg>
  );
}

function Level({ level }: { level: MotifLevel }) {
  if (level === 1) {
    return (
      <>
        {BOXES.map(([id, x, y], k) => (
          <i key={id} className={styles.dot} style={pos(x, y, 6, 6, k)} />
        ))}
        <i className={styles.found} style={pos(22, 144, 26, 26, 15)} />
        <i className={styles.found} style={pos(430, 90, 26, 26, 16)} />
        <i className={styles.found} style={pos(422, 420, 26, 26, 17)} />
        <i className={styles.ring} style={pos(125, 225, 150, 150, 18)} />
      </>
    );
  }
  if (level === 2) {
    return (
      <>
        {BOXES.map(([id, x, y, w, h], k) => (
          <i key={id} className={styles.outline} style={pos(x, y, w, h, k)} />
        ))}
        <i className={`${styles.swatch} ${styles.swLime}`} style={pos(32, 604, 28, 28, 15)} />
        <i className={`${styles.swatch} ${styles.swWhite}`} style={pos(72, 604, 28, 28, 16)} />
        <i className={`${styles.swatch} ${styles.swGray}`} style={pos(112, 604, 28, 28, 17)} />
      </>
    );
  }
  const four = level === 4;
  return (
    <>
      {BOXES.map(([id, x, y, w, h], k) => {
        const cls =
          id === 'logo'
            ? styles.fLogo
            : id.startsWith('n')
              ? styles.fNav
              : id.startsWith('h')
                ? four
                  ? styles.fHeadHi
                  : styles.fHead
                : id.startsWith('p')
                  ? styles.fText
                  : id === 'cta'
                    ? styles.fCta
                    : id === 'img'
                      ? styles.fImg
                      : styles.fCard;
        return (
          <i key={id} className={cls} style={pos(x, y, w, h, k)}>
            {id === 'img' ? <Silhouette /> : null}
            {id === 'logo' ? (
              <svg className={styles.mark} viewBox={`0 0 ${SYMBOL_WIDTH} ${SYMBOL_HEIGHT}`} aria-hidden="true" focusable="false" preserveAspectRatio="xMinYMid meet">
                <path d={SYMBOL_PATH} fillRule="evenodd" />
              </svg>
            ) : null}
          </i>
        );
      })}
      {four ? (
        <>
          <i className={styles.fMark} style={pos(32, 230, 150, 5, 15)} />
          <i className={styles.fMark} style={pos(48, 446, 36, 4, 16)} />
          <i className={styles.fMark} style={pos(248, 446, 36, 4, 17)} />
          <i className={styles.fMark} style={pos(448, 446, 36, 4, 18)} />
        </>
      ) : null}
    </>
  );
}

export function ProcessMotif({ level, panel = false }: { level: MotifLevel; /** Fundo escuro (nível 3 e 4 e prévia na lente) */ panel?: boolean }) {
  return (
    <div className={styles.motif} data-level={level} {...(panel || level >= 3 ? { 'data-panel': '' } : {})} aria-hidden="true">
      <Level level={level} />
    </div>
  );
}
