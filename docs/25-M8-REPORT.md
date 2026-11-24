# M8: Refino e matriz de motion (relatório)

Data: 2026-11-23. Escopo: só M8. Sem deploy, sem dependências novas, Figma não tocado.
**Status: aprovado visualmente pelo usuário em 2026-11-23. Estados do cursor (Link, Drag, Press, rótulos) ficam fora do escopo até nova decisão.**
Fonte: Figma `229:416` (H2 · Matriz de movimento), `229:384` (H1 · Linguagem), `225:181` (F1 · Cursor), `225:270` (F3 · Reduced motion e fallbacks), `228:699` (G2 · Manifesto → Works).

## Implementado nesta etapa

- **Scroll spy + sublinhado por scaleX** (`PageNavigation`, `nav.module.css`): `html[data-spy]` recebe a seção sob o meio da tela (IntersectionObserver, `rootMargin -50 %`); o sublinhado lime do link acende por `transform: scaleX` em 200 ms ease-out (matriz "Navegação ativa"). Cópias do link na camada revelada têm `data-href`.
- **Âncoras do menu** (G2): a mais de 1 viewport, **íris** (disco lime cresce do link em 450 ms, a página salta, furo abre em 650 ms; Lenis parado durante); até 1 viewport, rolagem suave do Lenis; reduced motion, salto direto. Foco e hash vão para a seção de destino; o menu `<details>` fecha.
- **CTA magnético** (`CtaMagnet`): ponteiro a menos de 120 px, deslocamento ≤ 12 px, mola 300 / 28; só ponteiro fino e movimento permitido.
- **Cascata do Process**: elementos do motivo entram com 600 ms ease-out e 60 ms entre si (só opacidade), na ordem de leitura.
- **Física de Capabilities**: números da matriz (gravidade 2200 px/s², restituição 0,25); atrito ≈ 0,6 aproximado por amortecimento por contato.
- **Abrir obra**: 1000 ms (era 800), fechar 700 ms.
- **Impressão** (F3): estado plano, fundo branco, texto preto, sem camada revelada, sem canvas, sem preloader, sem fundo lime, cenas presas viram blocos em sequência (`src/styles/print.css`).

## Matriz H2, linha a linha

Legenda: **Feito** = implementado e verificado; **Parcial** = implementado com diferença; **Pendente** = não implementado, precisa de decisão; **N/A** = removido por decisão do usuário.

| Elemento | Estado | Observação |
|---|---|---|
| Disco do loader | Feito (M2) | Progresso real, cobre em 700 ms; Ø 200 no mobile não conferido |
| Íris de abertura | Feito (M2) | 1200 ms; furo até Ø 320 / 208 conferido nas capturas do M2 |
| Lente · posição | Feito | Mola 1 / 180 / 24; estática em reduced motion; lupa 144 px acima do dedo; varredura ≈ 9 s |
| Lente · raio | **Parcial** | Matriz: 320 → 400 → 1800. O app usa 220/280 no Hero (decisão do usuário: lente menor), 420 em Works, 300 no Process, 400 na Connection; abrir 1800 |
| Lente · squash | Feito | ≤ 6 %, desligado em reduced motion e no mobile |
| Letras de 4PLAIN | **Parcial / N/A** | As ondas e a repulsão foram removidas do Hero a pedido do usuário; o meio-tom substituiu o efeito. Não revisto visualmente após a V3.x |
| Palavras do Manifesto | Feito (M3) | Scrub em ordem de leitura; já acesas em reduced motion |
| Linha de progresso | Feito (M3) | scaleY, scrub |
| Linhas de Works | Feito (M4) | Contorno → lime por opacidade em 200 ms; instantâneo em reduced motion |
| Prévia na lente | **Parcial** | O mock da obra aparece na lente (450 ms não aplicável), mas a lente segue o ponteiro; a matriz pede que ela "vá à linha" |
| Abrir obra | Feito | clip-path circular do clique, 1000 ms ease in-out; crossfade/instantâneo em reduced motion |
| Fidelidade do Process | Feito (M8) | Cascata de 60 ms, 600 ms ease-out |
| Chips de Capabilities | Feito (M6/M8) | Queda na entrada; números da matriz; lista final estática em reduced motion |
| Arrasto de chip | Feito (M6) | 1:1 com inércia ao soltar; toque e mouse |
| Onda e inversão | **Parcial** | Fundo lime + onda sobem por translateY em scrub (1200 ms de easing in/out); o Figma pede path morph |
| CTA magnético | Feito (M8) | Mola 300 / 28, ≤ 12 px |
| Estados do cursor | **Pendente** | O app tem ponto + anel da lente. Faltam `data-cursor`, o estado Link (Ø 72 com rótulo VER/ABRIR/FALAR, magnético a 120 px), o Drag (Ø 88 com setas) e o Press (Ø 44 em 100 ms). Precisa de decisão: substitui o cursor da lente? |
| Navegação ativa | Feito (M8) | Scroll spy, sublinhado scaleX, 200 ms ease-out |

Outras linhas do spec:
- F1 "campos de texto e foco por teclado": cursor nativo preservado em links e a lente encaixa no foco por teclado (M1); não há input no site.
- F3 "dispositivo lento": o governador (tiers 0 a 4) desliga squash, meio-tom e magnificação; **não** simplifica a física de Capabilities nem reduz a resolução da camada revelada.
- G2 "Manifesto → Works" disparado pelo **fim do pin**: **não implementado**: forçaria uma transição automática no meio da rolagem (scroll-jacking, que o plano evita no mobile). Só o gatilho por menu (íris) existe.

## Verificado

- `tsc`, `eslint`, 120 testes, build.
- `scripts/nav-motion-shots.mjs`: 9 checagens PASS sem contato (spy, sublinhado scaleX, íris, chegada com hash e foco, rolagem suave, reduced motion, cascata 0 / 60 / 120 ms, impressão com os 4 quadros em sequência) e 3 com contato de teste (CTA magnético 12 px e retorno).
- Regressão: Connection (12), Capabilities (16), Process (25), Works (29), Manifesto/Hero (17) PASS.
- Capturas em `docs/evidence/m8-motion/`.

## Não verificado / limites

- O agente `motion-reviewer` do gate do plano não foi executado (não pedido; a matriz acima é a auditoria manual).
- Impressão verificada só por emulação de mídia (`page.emulateMedia`), não em impressora nem PDF.
- Governador calibrado só no Chromium headless por software; não medido em aparelho real nem Safari/Firefox. O script `halftone-perf.mjs` não registra quadros no headless.
- A íris entre âncoras não foi comparada quadro a quadro com o storyboard G2 (900 ms furo / 1300 ms total no Figma; aqui 450 + 650 ms).
- Comparações com o Figma por captura lado a lado, não por pixel.
