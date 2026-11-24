import { nav, hero } from '@/data/content.pt-br';
import { SymbolMark } from '@/features/scenes/entrance/symbol';
import { headBarClip, headRibbonClip } from '@/features/scenes/entrance/wave-shape';
import styles from './nav.module.css';

/**
 * Navegação do Hero. Interativa só na camada plana; na revelada vira cópia visual sem links.
 * Em telas estreitas, "Menu" usa <details> (funciona sem JavaScript).
 */
export function SiteNav({ interactive, current, secondary = false }: { interactive: boolean; current?: string | undefined; secondary?: boolean }) {
  // `secondary`: cópia do cabeçalho dentro de uma cena presa (Works, Process). Segue clicável com o mouse e o toque, mas fica fora do teclado e dos
  // leitores de tela (a navegação principal é a do Hero): sem landmark repetido e sem 15 paradas de Tab.
  const tab = secondary ? { tabIndex: -1 } : {};
  return (
    <div className={styles.header}>
      {interactive ? (
        <>
          <span className={styles.bar} data-hwave="bar" style={{ clipPath: headBarClip(0) }} aria-hidden="true" />
          <span className={styles.ribbon} data-hwave="ribbon" style={{ clipPath: headRibbonClip(0) }} aria-hidden="true" />
        </>
      ) : null}
      {interactive ? (
        <a className={styles.brand} href="#topo" aria-label={`${hero.wordmark.text}, início`} {...tab}>
          <SymbolMark className={styles.logo} />
        </a>
      ) : (
        <span className={styles.brand}>
          <SymbolMark className={styles.logo} />
        </span>
      )}

      {interactive ? (
        <nav className={styles.nav} {...(secondary ? { "aria-hidden": true as const } : { "aria-label": "Principal" })}>
          <ul className={styles.list}>
            {nav.items.map((item) => (
              <li key={item.href}>
                <a className={`label ${styles.link}`} href={item.href} data-nav-link {...tab} {...(item.href === current ? { "aria-current": "true" as const } : current ? { "data-dim": "" } : {})}>
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      ) : (
        <ul className={`${styles.list} ${styles.nav}`}>
          {nav.items.map((item) => (
            <li key={item.href}>
              <span className={`label ${styles.link}`} data-nav-copy data-href={item.href} {...(item.href === current ? { "data-current": "true" } : current ? { "data-dim": "" } : {})}>
                {item.label}
              </span>
            </li>
          ))}
        </ul>
      )}

      {interactive ? (
        <details className={styles.menu}>
          <summary className={`label ${styles.summary}`} data-nav-link {...tab}>
            {nav.menu.text}
            <span className={styles.bars} aria-hidden="true" />
          </summary>
          <ul className={styles.panel}>
            {nav.items.map((item) => (
              <li key={item.href}>
                <a className={`label ${styles.panelLink}`} href={item.href} {...tab}>
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </details>
      ) : (
        <span className={styles.menu}>
          <span className={`label ${styles.summary}`} data-nav-copy>
          {nav.menu.text}
          <span className={styles.bars} aria-hidden="true" />
          </span>
        </span>
      )}
    </div>
  );
}
