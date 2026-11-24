import type { RefObject } from 'react';
import styles from './cursor.module.css';

export interface LensCursorProps {
  rootRef: RefObject<HTMLDivElement | null>;
  ringRef: RefObject<HTMLDivElement | null>;
  dotRef: RefObject<HTMLDivElement | null>;
  focusRef: RefObject<HTMLDivElement | null>;
}

/**
 * Sobreposição da lente: anel (a janela), ponto (o ponteiro real), haste (toque) e anel de foco
 * de teclado. Só markup; o controlador move tudo por transform/estilo, sem re-render do React.
 */
export function LensCursor({ rootRef, ringRef, dotRef, focusRef }: LensCursorProps) {
  return (
    <div ref={rootRef} className={styles.overlay} aria-hidden="true" data-lens-overlay>
      <div ref={ringRef} className={styles.ring} hidden>
        <span className={styles.stem} />
      </div>
      <div ref={dotRef} className={styles.dot} hidden />
      <div ref={focusRef} className={styles.focus} hidden />
    </div>
  );
}
