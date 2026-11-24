/** A lente só liga com `clip-path` e `inert` disponíveis. Sem isso, a página fica no estado plano. */
export function supportsLens(win: { CSS?: { supports?: (property: string, value: string) => boolean } } = window): boolean {
  try {
    const css = win.CSS;
    if (!css || typeof css.supports !== 'function') return false;
    return css.supports('clip-path', 'circle(0px at 0px 0px)') && 'inert' in HTMLElement.prototype;
  } catch {
    return false;
  }
}
