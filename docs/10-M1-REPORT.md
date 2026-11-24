# Relatório M1: Hero A v2 funcionando

Data: 2026-11-18. Escopo autorizado: M0 + M1. **Nada de M2, nada de deploy, nenhum serviço pago, nenhum navegador baixado.** Figma não foi tocado em M0/M1.

Legenda: **[F]** medido ou observado · **[H]** hipótese · **[R]** recomendação.

## 1. Resumo

[F] O Hero A v2 roda no app: camada plana + camada revelada (mesma árvore, modos de token diferentes), lente por `clip-path` escrito por JS, mola, ampliação de 5 %, letras sobre a onda (≤ 30 px, ≤ 3°), toque com “segurar para abrir”, teclado, reduced motion, fallback sem JS e sem suporte a `clip-path`.
[F] `npm run check` verde (typecheck, lint, 50 testes). QA funcional em produção: 43/43. Um bug real foi achado e corrigido nesta rodada (RAF duplicado, §5).
[F] Fidelidade visual (SSIM contra o Figma): desktop plano 0,942 · desktop com lente 0,939 · mobile plano 0,910 · mobile com lupa 0,897.
[H→não verificado] Dispositivo de toque real, Safari/Firefox, leitor de tela, axe-core e Lighthouse **não foram rodados**.

## 2. O que foi implementado, por marco

| Marco | Entregue | Verificação |
|---|---|---|
| M0 | Fundação, tokens do Figma → CSS/TS, MotionProvider, testes, docs (ver `09-M0-REPORT.md`) | 30 testes, build |
| M0.1 | Spike da técnica da lente (medido, `docs/02-LENS.md` §5, `docs/spikes/lens-bench/`) | números no doc |
| M1.1 | Estrutura do Hero: grade, nav, assinatura, palavra 4PLAIN vazada, símbolo 4P reconstruído, 7 curvas, frase, dica, indicador de rolagem | capturas × Figma |
| M1.2 | Camada revelada (`aria-hidden` + `inert`), recorte dinâmico, janela do P com a onda, fallback sem JS | testes de integração + QA |
| M1.3 | Mola (`stepSpring`), squash por velocidade (≤ 6 %), ampliação 5 % (`scale(1.05)` + raio ÷ 1,05), estados repouso/hover/aberta | QA mouse, perf |
| M1.4 | Letras individuais sobre a cúbica da onda, fase ligada à posição da lente (±0,2), limites 30 px / 3° | testes unitários + QA |
| M1.5 | Toque: lupa deslocada 144 px do dedo, segurar 450 ms abre, varredura automática em ponteiro grosso, sem hover | QA por CDP |
| M1.6 | Governador de qualidade (5 degraus), medições, QA, orçamento de JS | §5 e §6 |

## 3. Arquivos

Criados/alterados em M1 (detalhe de M0 em `09-M0-REPORT.md`):
- `src/features/lens/{LensController.tsx,RevealScope.tsx,lens.module.css,types.ts}` e `engine/{spring,governor,clip,support}.ts`
- `src/features/cursor/{LensCursor.tsx,cursor.module.css}`, `src/features/nav/{SiteNav.tsx,nav.module.css}`
- `src/features/scenes/entrance/{Entrance,HeroLayer,WaveWord,symbol}.tsx`, `hero.module.css`, `symbol.module.css`
- `src/lib/wave.ts`, `src/motion/{MotionProvider.tsx,motion-context.ts}` (ScrollTrigger sob demanda)
- `scripts/{capture,qa,perf}.mjs`
- Testes: `tests/unit/lens-engine.test.ts` (15), `tests/integration/hero-layer.test.tsx` (5)
- Evidências: `docs/evidence/m1/` (figma-*, app-*, side-*, diff-*, qa-report.json, perf-report.json, perf-mobile.json)

## 4. Dependências

Desde M0 só entrou **`@playwright/test` 1.65.1** (dev). Nenhum navegador foi baixado: usa o headless shell 1243 já instalado. Sem Three.js, sem R3F, sem libs de física.

## 5. Desempenho (M1.6)

Condições [F]: build de produção (`next start`), 1440 × 900, DPR 1, 4 s de movimento contínuo, governador desligado (`gov=0`) salvo onde indicado. O headless shell rasteriza por software: os números servem para comparar cenários, não como veredito de GPU.

| Cenário | FPS | quadro méd/p95/máx (ms) | tick da lente méd/p95 (ms) |
|---|---|---|---|
| Repouso, ampliação ligada | 60 | 16,7 / 18 / 24 | 0,14 / 0,30 |
| Ampliação desligada (`mag=0`) | 60 | 16,7 / 18 / 23 | 0,14 / 0,20 |
| Hover no símbolo Ø400 | 60 | 16,7 / 18 / 20 | 0,10 / 0,20 |
| Aberta Ø1800 | 58 | 17,1 / 22 / 40 | 0,15 / 0,30 |
| Aberta Ø1800, sem ampliação | 60 | 16,7 / 18 / 28 | 0,14 / 0,30 |
| 3 camadas | 60 | 16,7 / 18 / 24 | 0,22 / 0,40 |
| 4 camadas | 60 | 16,7 / 18 / 22 | 0,25 / 0,50 |
| CPU 4×, repouso | 60 | 16,7 / 20 / 26 | 0,58 / 1,0 |
| CPU 4×, aberta | 58 | 17,2 / 25 / 36 | 0,74 / 1,3 |
| CPU 4×, aberta, governador ligado | 59 | 16,9 / 22 / 32 | 0,70 / 1,3 (degrau 2) |
| CPU 6×, aberta, governador ligado | 51 | 19,7 / 29 / 34 | 1,06 / 2,1 (degrau 3) |
| Mobile 390, aberta, CPU 4× (arrasto horizontal) | 60 | 16,7 / 19 / 20 | 0,74 / 1,3 |

Outras medidas [F]:
- Memória: heap JS 4,7 a 6,2 MB, variação ≤ 1,8 MB em 4 s; sem tarefas longas (> 50 ms) em nenhum cenário.
- Navegador do app (GPU real, monitor de 135 Hz, viewport 967 × 905, eventos de ponteiro sintéticos): repouso 136 FPS (quadro p95 8 ms); aberta Ø1800 135 FPS (p95 10 ms, máx 18 ms).
- JS inicial da home: **211,6 KB gzip** (orçamento 260 KB).
- Custo da ampliação de 5 %: sem diferença mensurável no tick (0,14 ms nos dois casos); no quadro, a lente aberta tem p95 22 vs 18 ms com/sem ampliação (um rodada, ruído possível).
- Custo do tick é ≈ 0,1 a 1 ms; o custo do `clip-path` aparece no raster (quadro), não no tick. Com a lente aberta e CPU 4× o p95 do quadro (22 a 25 ms) **passa do orçamento de 16,7 ms** de `05-QUALITY.md`; o governador sobe para o degrau 2 (raio ≤ 520) e segura a média em ~59 FPS.

**Bug achado e corrigido: RAF duplicado.** [F] Havia duas cadeias de `requestAnimationFrame` (121 chamadas em 2 s cada): o `gsap.ticker` e o `_rafBugFix` do ScrollTrigger, que roda enquanto o plugin está registrado, mesmo sem gatilhos. [F] Correção: ScrollTrigger passou a ser carregado sob demanda (`loadScrollTrigger()`), o Hero não o usa. Medido depois: uma cadeia (QA: ≤ 75 chamadas/s). Efeito colateral bom: −16 KB gzip.

## 6. Testes

- Unitários/integração: 50 passando (`npm run check`: typecheck, lint, vitest).
- `scripts/qa.mjs` em produção, 43/43: 4 larguras (390/768/1024/1440) sem overflow nem aviso de console/hidratação; mouse (lente segue, `clip-path` no DOM, sem custom property, fase ±0,2, abrir ao pressionar); letras (≤ 30 px, ≤ 3°, linha de base plana na camada plana); RAF único; teclado (foco chega à nav, outline de 2 px, lente encaixa, Escape recolhe, nada focável na camada revelada); reduced motion (sem ticker, lente estática ao pressionar); sem JS (conteúdo no HTML do servidor, camada revelada `display:none`); sem suporte a `clip-path` (lente não ativa, camada revelada oculta); toque por CDP (lupa aparece, segurar abre, soltar recolhe, deslocamento do dedo).
- Alinhamento horizontal das letras entre a palavra plana e a revelada: ±0,7 px a 1440 e a 390.

## 7. Comparação com o Figma

Capturas em `docs/evidence/m1/` (`side-*` = Figma à esquerda, app à direita; `diff-*` = diferença). Inspecionei desktop com lente e mobile com lupa: composição, tipografia, símbolo, janela do P com a onda, posição do bloco de texto e da lupa coincidem.
Diferenças restantes:
- Lupa mobile: o Figma desenha um círculo cinza (dedo) abaixo da lupa; o app não o desenha (é ilustração do gesto, não elemento do produto). [R] manter assim.
- O app mostra um aro lime fino em volta da lente, ausente no Figma desktop. [H] vem da camada de cursor (anel com 4 marcas); [R] decidir na revisão se o aro fica.
- O Figma demonstra a lente em Ø480; os tokens dizem repouso Ø320 / hover Ø400. O runtime usa os tokens; as capturas usam `ld=480`.
- Dev: o indicador “N” do Next aparece nas capturas feitas no servidor de desenvolvimento; não existe em produção.

## 8. Problemas e limitações (sem maquiagem)

1. **Toque vertical após segurar**: `touch-action: pan-y` deixa o navegador assumir o gesto; arrastar na vertical depois de abrir cancela a lente (pointercancel). Arrasto horizontal funciona (medido). Não testei em aparelho real.
2. **Reduced motion**: sem hover contínuo; a lente aparece estática ao pressionar, focar ou tocar. É decisão minha de M1; [R] avaliar com você se o seguimento direto (sem mola) é aceitável.
3. **CPU 4× com a lente aberta**: p95 de quadro acima de 16,7 ms (§5). Mitigação por governador, não por eliminação do custo.
4. **Menu mobile** (`<details>`) é um acréscimo necessário para o link “Menu” funcionar sem JS; não está no Figma. As âncoras da nav apontam para seções que ainda não existem.
5. **Tablet (768 a 1023)** usa a composição desktop escalada; não há quadro do Figma para essa faixa.
6. Medições de GPU real vieram de eventos sintéticos em um único monitor/viewport. Não testei Safari, Firefox, iOS, Android real, leitor de tela, axe-core nem Lighthouse.
7. Dois ids de SVG (`pauta-clip`) existem só na camada revelada (referência interna do `clipPath`); não são conteúdo.

## 9. Próximo passo recomendado

1. Você abre `http://127.0.0.1:3102` (produção local) ou roda `npm run dev` e valida a sensação da lente: tamanho, inércia, ampliação, letras.
2. Decidir os itens 1, 2 e o aro lime (§7, §8).
3. Só então propor M2 (seção seguinte). **M2 não foi iniciado.**
