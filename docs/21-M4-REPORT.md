# M4: Works (relatório)

Data: 2026-11-23. Escopo: só M4. Sem deploy, sem dependências novas, Figma não tocado.
**Status: aprovado visualmente pelo usuário em 2026-11-23.**
Fonte visual: Figma desktop `216:128` (índice), `216:171` (Método Eixo), `216:231` (Bicho de Casa), `215:289` (Personal Trainer), `216:289` (Bio 4PLAIN); mobile `221:352` (índice), `221:180`, `221:227`, `221:274`, `221:305`.
Decisões do usuário usadas aqui (2026-11-21): imagens dos mocks = arte própria/placeholders; "Caio Brandão" fica, marcado como estudo fictício.

## O que foi feito

- **Dados** (`src/data/works.ts`): 4 obras com os textos do Figma (desktop e as versões curtas do mobile), textos de interface com `source`, helpers de âncora/id.
- **Índice** (`#trabalhos`): 4 títulos Anton 112 em contorno, meta à direita, nota de rodapé. A lente (420 px; 208 px em toque) mostra o mock da obra sob o ponteiro; a linha ativa vira lime cheio (sobreposição por opacidade). Cada linha é um link real (`#obra-<slug>`).
- **4 páginas de obra** com as composições do Figma (títulos, tabelas Natureza/Ano/Escopo/Situação, descrição, mock). Plano = paleta apagada; lente (400, Bicho 420, Bio 360) = cores do mock. Bio 4PLAIN usa o esquema lime/olive. Mobile: layouts 390 do Figma (sem linha Escopo; Personal Trainer sem tabela).
- **Abertura em círculo**: `clip-path` a partir do clique (0,8 s), seção alinhada ao topo, rolagem travada (Lenis `stop` + `overflow`), foco no título. Voltar (botão ou Esc) fecha em círculo e devolve o foco à linha. "Próximo" troca de obra com fade de 0,2 s. Reduced motion: troca imediata.
- **Mocks** (`WorkMock.tsx` + `mocks.module.css`): composições em CSS/SVG medidas em `cqw`, sem fotografia (silhuetas e formas). Textos dentro das peças foram lidos dos mocks do Figma; Bio não usa nome nem @ pessoal.
- **Lente**: `RevealScope` ganhou `lensD` (diâmetro por cena, `data-lens-d`) e o `LensController` lê esse atributo. Nova cena `work-detail` no `SceneId`. Duas lentes independentes: `works` e `work-detail`.
- **Sem JS**: o índice vira lista de âncoras e as 4 obras ficam empilhadas (acessíveis).

## Verificado

- `tsc`, `eslint` (src, tests, script), 89 testes (11 novos: dados e marcação), build.
- `scripts/works-shots.mjs`: 29 checagens PASS (índice, hover, lente 420 px, abertura em círculo das 4 obras, alinhamento, foco, Próximo, Voltar, Esc, mobile sem rolagem horizontal, reduced motion, sem JS, console limpo).
- Capturas em `docs/evidence/m4-works/` (desktop: índice, hover, 4 obras plano e com lente; mobile 390: índice e 4 obras).

## Bugs achados e corrigidos

- Rótulos do cabeçalho ficavam grandes (`font: inherit` do botão anulava `.label`).
- O mock do índice não aparecia (o `data-slug` estava no elemento interno, não no que recebe a classe).
- Descrição duplicada no mobile (estilo inline anulava o `display:none`).
- Avatar do mock da Bio sobrepunha o nome.

## Não verificado / limites

- Mocks são **placeholders ilustrativos**: sem as fotografias do Figma. Antes de publicar, trocar por arte com origem registrada em `assets-src/SOURCES.md` (pendência de direitos continua).
- Composições comparadas por captura lado a lado, não por pixel. A lente do índice mostra o mock num retângulo fixo (não segue o ponteiro).
- Lupa mobile: nos testes o foco programático no título faz a lente enquadrar o título (modo teclado). Num toque real o foco não deve ser `:focus-visible`; não testado em aparelho.
- Sem "Próximo" no mobile (o Figma mobile não tem); sem deep link por hash (`#obra-…` ao carregar não abre a obra).
- Não testados: Safari, Firefox, iOS, aparelho real, Lenis com barras do iOS, tablet.
- Menu: `#processo`, `#capacidades` e `#contato` ainda apontam para seções que não existem.
