import { SYMBOL_HEIGHT, SYMBOL_PATH, SYMBOL_WIDTH } from '@/features/scenes/entrance/symbol';
import { connection, hero, nav } from '@/data/content.pt-br';
import { siteDescription } from '@/data/site';
import styles from './motif.module.css';

/**
 * Motivo do Process: a página da própria 4plain em quatro graus de acabamento (caixa de 640; o mobile é a mesma composição em 320).
 * 1 = pontos e achados (diagnóstico), 2 = contornos, paleta e tipografia (direção), 3 = conteúdo real (construção), 4 = acabamento (lime e marcas).
 * Cada elemento carrega as quatro camadas; o nível (`--lv`) liga cada uma por opacidade ou `clip-path`.
 * - `level` fixo: quadro estático (sem JS, movimento reduzido, prévia da lente).
 * - `live`: o nível acompanha `data-step` da seção e a página se transforma de uma etapa para a outra (a rolagem só troca o número).
 * Todo o texto vem do próprio site (hero, nav, contato, descrição); nada inventado. Decorativo: `aria-hidden`.
 */
export type MotifLevel = 1 | 2 | 3 | 4;

// [id, x, y, w, h] na caixa de 640
const BOXES = {
  logo: [24, 18, 56, 28],
  n1: [360, 26, 60, 12],
  n2: [440, 26, 60, 12],
  n3: [520, 26, 60, 12],
  h1: [32, 112, 380, 30],
  h2: [32, 154, 320, 30],
  h3: [32, 196, 260, 30],
  p1: [32, 252, 300, 10],
  p2: [32, 272, 280, 10],
  p3: [32, 292, 240, 10],
  cta: [32, 336, 180, 48],
  img: [440, 100, 176, 284],
  b1: [32, 430, 176, 150],
  b2: [232, 430, 176, 150],
  b3: [432, 430, 176, 150],
} as const;
type BoxId = keyof typeof BOXES;
const ORDER = Object.keys(BOXES) as BoxId[];

const pct = (v: number) => `${((v / 640) * 100).toFixed(3)}%`;
const pos = (x: number, y: number, w: number, h: number, d = 0): React.CSSProperties => ({ left: pct(x), top: pct(y), width: pct(w), height: pct(h), '--d': d }) as React.CSSProperties;
const at = (id: BoxId) => {
  const [x, y, w, h] = BOXES[id];
  return pos(x, y, w, h, ORDER.indexOf(id));
};

// Frase do Hero em três linhas: "Não criamos artes," / "resolvemos" / "problemas".
const [part1 = '', part2 = ''] = hero.descriptor.text.split(', ');
const [word1 = '', word2 = ''] = part2.split(' ');
const HEAD = [`${part1},`, word1, word2];
// Só o corpo da descrição do site (a primeira frase é o próprio Hero).
const BODY = siteDescription.text.slice(siteDescription.text.indexOf('. ') + 2);
const NAV = nav.items.slice(0, 3).map((i) => i.label);

function Mark({ className }: { className?: string | undefined }) {
  return (
    <svg className={className} viewBox={`0 0 ${SYMBOL_WIDTH} ${SYMBOL_HEIGHT}`} aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid meet">
      <path d={SYMBOL_PATH} fillRule="evenodd" />
    </svg>
  );
}

/** Ponto, contorno e (opcional) conteúdo do nível 3 e do acabamento do nível 4 de um mesmo bloco. */
function Box({ id, fill, hi, fillClass }: { id: BoxId; fill?: React.ReactNode; hi?: React.ReactNode; fillClass?: string | undefined }) {
  return (
    <i className={styles.box} style={at(id)}>
      <b className={styles.dot} />
      <b className={styles.outline} />
      {fill ? <b className={`${styles.fill} ${fillClass ?? ''}`}>{fill}</b> : null}
      {hi ? <b className={styles.hi}>{hi}</b> : null}
    </i>
  );
}

function Wave({ className }: { className: string | undefined }) {
  return (
    <svg className={className} viewBox="0 0 176 150" aria-hidden="true" focusable="false" preserveAspectRatio="none">
      <path d="M0 96C28 56 56 56 88 82S148 112 176 64" />
      <path d="M0 116C28 76 56 76 88 102S148 132 176 84" />
    </svg>
  );
}

export function ProcessMotif({ level = 4, live = false, panel = false }: { level?: MotifLevel; /** Segue `data-step` da seção (etapa atual) em vez de um nível fixo */ live?: boolean; /** Fundo escuro mesmo nos níveis 1 e 2 (prévia na lente) */ panel?: boolean }) {
  return (
    <div className={styles.motif} {...(live ? { 'data-live': '' } : { 'data-level': level })} {...(panel ? { 'data-panel': '' } : {})} aria-hidden="true">
      <i className={styles.bg} />
      <div className={styles.board}>
        {/* nível 1: achados do diagnóstico */}
        <i className={`${styles.found} ${styles.l1}`} style={pos(22, 144, 26, 26, 15)} />
        <i className={`${styles.found} ${styles.l1}`} style={pos(430, 90, 26, 26, 16)} />
        <i className={`${styles.found} ${styles.l1}`} style={pos(422, 420, 26, 26, 17)} />
        <i className={`${styles.ring} ${styles.l1}`} style={pos(125, 225, 150, 150, 18)} />

        {/* nível 2: paleta e tipografia da direção */}
        <i className={`${styles.swatch} ${styles.swLime} ${styles.l2}`} style={pos(32, 604, 28, 28, 15)} />
        <i className={`${styles.swatch} ${styles.swWhite} ${styles.l2}`} style={pos(72, 604, 28, 28, 16)} />
        <i className={`${styles.swatch} ${styles.swGray} ${styles.l2}`} style={pos(112, 604, 28, 28, 17)} />
        <i className={`${styles.specDisplay} ${styles.l2}`} style={pos(168, 598, 56, 40, 18)}>
          Aa
        </i>
        <i className={`${styles.specBody} ${styles.l2}`} style={pos(228, 598, 56, 40, 19)}>
          Aa
        </i>

        <Box id="logo" fill={<Mark className={styles.mark} />} hi={<Mark className={styles.markHi} />} />
        {NAV.map((label, k) => {
          const id = (['n1', 'n2', 'n3'] as const)[k] as BoxId;
          return <Box key={id} id={id} fill={<span className={styles.navText}>{label}</span>} hi={k === 1 ? <span className={`${styles.navText} ${styles.navOn}`}>{label}</span> : undefined} />;
        })}
        {HEAD.map((line, k) => {
          const id = (['h1', 'h2', 'h3'] as const)[k] as BoxId;
          return <Box key={id} id={id} fill={<span className={styles.headText}>{line}</span>} hi={<span className={`${styles.headText} ${k === 2 ? styles.headLime : styles.headWhite}`}>{line}</span>} />;
        })}
        <i className={`${styles.underline} ${styles.l4wipe}`} style={pos(32, 230, 150, 5, 15)} />
        <Box id="p1" />
        <Box id="p2" />
        <Box id="p3" />
        <i className={`${styles.body} ${styles.l3wipe}`} style={pos(32, 248, 300, 60, 12)}>
          {BODY}
        </i>
        <Box id="cta" fill={<span className={styles.ctaText}>{connection.ctaWhatsapp.text}</span>} fillClass={styles.ctaFill} />
        <Box
          id="img"
          fillClass={styles.imgFill}
          fill={
            <>
              <span className={styles.lensRing} />
              <span className={styles.lensGlass} />
            </>
          }
          hi={<span className={styles.lensLime} />}
        />
        <Box id="b1" fillClass={styles.card} fill={<Wave className={styles.waveGrey} />} hi={<Wave className={styles.waveLime} />} />
        <Box id="b2" fillClass={styles.card} fill={<span className={styles.dotsGrey} />} hi={<span className={styles.dotsLime} />} />
        <Box id="b3" fillClass={styles.card} fill={<Mark className={styles.bigMark} />} hi={<Mark className={styles.bigMarkLime} />} />
        <i className={`${styles.mk} ${styles.l4wipe}`} style={pos(48, 446, 36, 4, 16)} />
        <i className={`${styles.mk} ${styles.l4wipe}`} style={pos(248, 446, 36, 4, 17)} />
        <i className={`${styles.mk} ${styles.l4wipe}`} style={pos(448, 446, 36, 4, 18)} />
      </div>
    </div>
  );
}
