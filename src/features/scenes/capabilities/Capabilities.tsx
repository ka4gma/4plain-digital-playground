import { capabilitiesUi, capabilityChips, capabilityWorld } from '@/data/capabilities';
import { makeBody, settle } from './physics';
import { CapabilitiesPhysics } from './CapabilitiesPhysics';
import styles from './capabilities.module.css';

/** Layout assentado do mobile: o Figma só tem o quadro "arraste com o dedo"; o repouso vem da mesma simulação (determinística), calculada no servidor. */
const mobileSettled = settle(
  capabilityChips.map((c) => makeBody({ id: c.id, cx: c.m.fall.cx, cy: c.m.fall.cy, w: c.m.w, h: c.m.h, angle: c.m.fall.r, rest: c.rest })),
  capabilityWorld.mobile,
);

const n = (v: number) => Number(v.toFixed(2));

/**
 * M6 Capabilities (Figma 213:171 / 213:198 e mobile 219:286). Oito peças caem e se apoiam no chão; apoiadas, "ganham peso"
 * (plano → sólido; Identidade visual e Motion design em lime). O HTML já nasce no estado assentado (sem JS, reduced motion e SEO);
 * com JS as peças voltam ao quadro "em queda" quando a cena entra na tela, caem por física e podem ser arrastadas.
 */
export function Capabilities() {
  return (
    <section id="capacidades" className={styles.section} aria-labelledby="capacidades-titulo">
      <div className={styles.stage}>
        <div className={styles.grid} />
        <h2 id="capacidades-titulo" className={styles.title}>
          {capabilitiesUi.title.text}
        </h2>
        <p className={styles.lead}>{capabilitiesUi.lead.text}</p>
        <div className={styles.floor} />
        <ul className={styles.pile} aria-label={capabilitiesUi.listLabel.text}>
          {capabilityChips.map((c, i) => {
            const m = mobileSettled[i]!;
            const s = c.d.settled!;
            return (
              <li
                key={c.id}
                className={styles.chip}
                data-chip={c.id}
                data-set=""
                {...(c.accent ? { 'data-accent': '' } : {})}
                style={
                  {
                    '--w': c.d.w,
                    '--h': c.d.h,
                    '--x': s.x,
                    '--y': s.y,
                    '--r': s.r,
                    '--mw': c.m.w,
                    '--mh': c.m.h,
                    '--mx': n(m.x - c.m.w / 2),
                    '--my': n(m.y - c.m.h / 2),
                    '--mr': c.rest,
                  } as React.CSSProperties
                }
              >
                <span className={styles.plain}>{c.label}</span>
                <span className={styles.solid} aria-hidden="true">
                  {c.label}
                </span>
              </li>
            );
          })}
        </ul>
        <p className={`label ${styles.hint}`}>{capabilitiesUi.hintMobile.text}</p>
      </div>
      <CapabilitiesPhysics sectionId="capacidades" />
    </section>
  );
}
