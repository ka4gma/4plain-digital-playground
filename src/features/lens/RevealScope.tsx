import styles from './lens.module.css';
import type { RevealScopeProps } from './types';

/**
 * Renderiza a cena duas vezes: camada plana (conteúdo real) e camada revelada (cópia decorativa).
 * Server Component. `children` recebe a sobreposição da lente (anel, ponto, foco), renderizada por cima.
 */
export function RevealScope({ scene, render, className, lensD, lensHoverD, children }: RevealScopeProps) {
  const classes = className ? `${styles.scope} ${className}` : styles.scope;
  return (
    <div className={classes} data-reveal-scope={scene} {...(lensD ? { "data-lens-d": lensD } : {})} {...(lensHoverD ? { "data-lens-hover-d": lensHoverD } : {})}>
      <div className={styles.plain} data-lens-layer="plain">
        {render('plain')}
      </div>
      <div className={styles.revealed} data-lens-layer="revealed" aria-hidden="true" inert>
        {render('revealed')}
      </div>
      {children}
    </div>
  );
}
