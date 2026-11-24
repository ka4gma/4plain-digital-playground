import styles from './symbol.module.css';

/**
 * Geometria do símbolo 4P, reconstruída e medida a partir do PNG da marca (818 × 531):
 * traço ≈ 100, raio 50, janela 267 × 165, haste que desce abaixo da base.
 * Em uso só como logotipo do cabeçalho (o símbolo gigante saiu do Hero na V3).
 */
export const SYMBOL_PATH =
  'M0,73 A13,13 0 0 1 13,60 L87,60 A13,13 0 0 1 100,73 L100,265 L346,265 L346,50 A50,50 0 0 1 396,0 L768,0 A50,50 0 0 1 818,50 L818,312 A50,50 0 0 1 768,362 L450,362 L450,525 A6,6 0 0 1 444,531 L352,531 A6,6 0 0 1 346,525 L346,362 L50,362 A50,50 0 0 1 0,312 Z M451,100 L717,100 L717,264 L451,264 Z';

export const SYMBOL_WIDTH = 818;
export const SYMBOL_HEIGHT = 531;

/** Marca pequena (logotipo da navegação): mesma geometria, sem janela decorada. */
export function SymbolMark({ className }: { className?: string | undefined }) {
  return (
    <svg className={`${styles.mark} ${className ?? ''}`} viewBox={`0 0 ${SYMBOL_WIDTH} ${SYMBOL_HEIGHT}`} aria-hidden="true" focusable="false">
      <path d={SYMBOL_PATH} fillRule="evenodd" />
    </svg>
  );
}
