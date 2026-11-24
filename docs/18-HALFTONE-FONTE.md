# Meio-tom na fonte do Hero (integrado ao app)

Status: implementado no app, sem deploy, aguardando aprovação visual. Origem: experimento 03 (`17-EXPERIMENTO-HALFTONE.md`), versão "meio-tom no cursor" aprovada pelo usuário.

## O que faz
Quando a lente passa sobre o 4PLAIN, a fonte se desfaz em pontos lime (malha a 45°) em volta da borda da lente. O miolo da lente (lime sólido, camada revelada) se funde aos pontos grandes da borda; os pontos encolhem até sumir a 1,55 raio. O contorno da fonte (DOM) some onde há pontos. Todo o resto do Hero e da lente segue como estava. A lente não foi removida.

## Arquivos
- `src/features/halftone/HalftoneWord.tsx` — componente cliente: cobertura da fonte, malha, desenho (WebGL; Canvas 2D de reserva).
- `src/features/halftone/halftone.module.css` — canvas entre a camada plana (z 0) e a revelada (z 1), `pointer-events: none`.
- `src/features/lens/lens-bus.ts` — canal mínimo controlador → quem desenha por cima. O controlador emite dentro do próprio tick (sem RAF novo).
- `src/features/lens/LensController.tsx` — +9 linhas: emite `{x, y, r, vx, vy, halftone}` em `write()` e `null` em `hideAll()`.
- `src/features/lens/engine/governor.ts` — nova flag `halftone: tier < 1`.
- `src/features/scenes/entrance/Entrance.tsx` — monta `<HalftoneWord scene="entrance" />`.
- Testes: `tests/unit/lens-bus.test.ts` (novo); `tests/integration/hero-layer.test.tsx` mocka o componente. QA/medição: `scripts/halftone-shots.mjs`, `scripts/halftone-perf.mjs`.

## Decisões
- **Pontos só em volta da lente.** Dentro dela fica a camada revelada (lime opaco). Os pontos nascem na borda e se fundem a ela. Não substitui a lente, não duplica conteúdo.
- **Cobertura = a mesma Anton, mesma posição do `<h1>`.** Linha de base lida de um `inline-block` vazio anexado e removido na hora da medição. Sem mudar a marcação aprovada.
- **WebGL, não Canvas 2D.** Medido (headless, GPU d3d11): arcos do Canvas 2D custavam ~1 ms por quadro (~4–5 ms com CPU 4×); atlas de sprites com `drawImage` ficou pior (~2,9 ms). Com o cálculo por ponto no vertex shader: +0,1 ms por quadro (CPU 1×). Canvas 2D de arcos fica como reserva se não houver WebGL.
- **Governador.** Meio-tom é decorativo: sai no primeiro degrau (`tier ≥ 1`). Com CPU 4× o meio-tom sai em ~1 s e a lente segue como sem meio-tom (tiers equivalentes ao baseline).
- **Aquecimento do pipeline** no build (um desenho recortado): evita o engasgo do primeiro hover.
- **Canvas invisível quando ocioso** (`visibility: hidden`); só a área da palavra tem canvas.
- `?ht=0` desliga o meio-tom (mesmo padrão de `?mag=0`, `?par=0`, `?gov=0`).
- Reduced motion: sem pulsar nem arrasto; a lente já só aparece no clique (comportamento existente).

## Verificado
- Typecheck, ESLint, 55 testes (8 arquivos) passando; build de produção.
- `scripts/halftone-shots.mjs` (11 checagens, 1440 e 390): canvas vazio em repouso; pontos com o mouse sobre a palavra; sem pontos com a lente longe dela; canvas e máscara limpos ao sair; `pointer-events: none`; link da navegação continua alvo do clique; toque (lupa em repouso) desenha; reduced motion estático; sem JS = h1 presente; console limpo.
- Custo (`scripts/halftone-perf.mjs`, varredura do mouse sobre a palavra, GPU d3d11): tick da lente 0,23 ms sem / 0,23–0,35 ms com meio-tom (CPU 1×); tier 0 em ambos.
- Capturas: `docs/evidence/halftone-app/` (1440 sobre P, L, A; tagline sem efeito; 390 toque; reduced; sem JS). Capturas usam `?gov=0` (o headless de software aciona o governador, que desliga o meio-tom por design).

## Não verificado / limites
- Safari, Firefox, aparelho com toque real. GPU diferente da AMD integrada usada nas medições.
- Toque: a lupa em repouso mostra o meio-tom; com o gesto de segurar (lente aberta, raio gigante) a lente cobre a palavra e os pontos ficam fora da tela. É consequência da lente existente.
- `mask-image` do `<h1>` é reescrita por quadro enquanto há pontos (custo de quadro pequeno, medido sem diferença de tier). Se virar problema: trocar por um recorte no canvas.
- Medição com CPU 4×: o baseline já sobe de degrau sozinho (tier 1–2); o meio-tom não piora isso depois de sair.
- Não commitado, não publicado.

## Revisão do Hero (lente menor, palavra centrada, sem contorno)
Pedido do usuário depois de ver o meio-tom no app. Divergências propositais do Figma (Figma não foi tocado):
- **Lente menor:** `lens-rest-d` 320 → 220 e `lens-hover-d` 400 → 280 em `figma/tokens.figma.json` (regenerado por `npm run tokens`). Aberta (clique) e mobile não mudaram.
- **Fonte plana sem contorno:** o contorno de 1,5 px (cujas diagonais do 4, A e N liam como linhas de fundo) virou preenchimento sólido `--ps-text-display` (#666, 3,5:1 sobre o preto: passa em texto grande).
- **Fonte alinhada à grade e centrada:** Anton "4PLAIN" tem avanço 2,574 em e tinta de 0,009 em a 2,536 em. Corpo = (largura − margens) / 2,527 faz a tinta ocupar exatamente 64 → 1376 px (margens da grade); `left` desconta o recuo do 4. Vertical: `top: 50%` + `translateY(-50% + 0,0079 em)` centra a tinta (altura de caixa 0,86 em, base reta). Mobile também centrado. Medido: tinta 64 → 1376 e centro vertical em 450 px (1440 × 900).
- **`padding-block: 0,06 em` no `.word`:** a tinta passa da caixa de linha (0,86 > 0,82 em) e a máscara do meio-tom cortava o topo das letras.
- **Rótulos:** `letter-spacing` de `.label` 0,08 → 0,12 em (nav e indicador de scroll).
- **Meio-tom:** alcance 1,55 → 1,7 raio (a lente menor deixa a faixa de pontos mais visível).
- Capturas: `docs/evidence/hero-clean/`. QA 11/11, 56 testes, build.

## Correção: o efeito sumia depois do clique
- **Causa:** o clique abre a lente (raio 900 px), os quadros pesam, o governador desce para o degrau 1+ e o meio-tom (que saía no degrau 1) ia junto. O governador só recuperava com p95 < 14 ms por 5 s, mas um quadro de 60 Hz já dura 16,7 ms: em tela de 60 Hz nunca recuperava (a ampliação da lente também não voltava). Reproduzido em headless com GPU: `tier` 0 → 1 → 2 e `painted: false` até o fim.
- **Correção:** (1) `halftone: tier < 3` (o meio-tom custa ~0,1 ms medido; sai só quando a lente já está perdendo a inércia); (2) `goodMs` 14 → 19 em `DEFAULT_GOVERNOR` (acima do quadro de 60 Hz e abaixo de `badMs` 22), para a recuperação existir.
- **Verificado:** clique, soltar, mover sobre a palavra: `painted: true` (antes `false`); captura `docs/evidence/hero-clean/1440-apos-clique.png`. 56 testes, 11 checagens de QA.
- **Limite:** o governador só recebe quadros enquanto a lente se mexe; após o clique o degrau só desce de volta com ~5 s de movimento contínuo. Com CPU 4× o degrau sobe sozinho (já era assim) e o meio-tom sai no degrau 3.

## Revisão: meio-tom também no fundo (2026-11-21)

Pedido do usuário: o mesmo efeito da fonte, quando a lente passa, também no fundo.
- `HalftoneWord.tsx`: a malha agora cobre a cena inteira (não só a caixa da palavra). Pontos do fundo têm cobertura fixa `BG_COV = 0.22` (pontos menores); pontos sobre as letras mantêm a cobertura real (pontos maiores), então a silhueta da fonte aparece em meio-tom dentro do halo. Mesmo alcance, mesmo pulsar, mesmo empurrão.
- Pontos sob elementos marcados com `data-halftone-skip` (cabeçalho/navegação e dica de rolagem) não existem: o efeito nunca cobre links.
- A máscara do contorno da fonte (DOM) só é aplicada quando a lente alcança as letras.
- Evidência: `docs/evidence/halftone-bg/` (`scripts/halftone-bg-shots.mjs`): lente sobre a palavra, sobre o fundo vazio e perto do cabeçalho. Console limpo.
- Não medido: custo por quadro (o canvas agora tem o tamanho da cena; o script de performance antigo não registrou quadros no headless). O governador continua desligando o meio-tom no degrau 3.

### Textura ambiente (mesma data, segundo pedido)

Pedido: o efeito deve ser visível sem a lente, em loop, como textura.
- Passada extra no mesmo programa WebGL (uniform `uC`): sem lente, todos os pontos do fundo são desenhados em cinza (`AMB_RGB`, ~#3d3d3d) com raio modulado por uma soma de senoides lentas (periódicas, sem Math.random, ~8 s de ciclo): vira "nuvens" de meio-tom que se movem. Os pontos sobre as letras ficam de fora (a fonte aparece como recorte na textura). Perto da lente a textura some (`1 - k`) e o halo lime assume.
- Loop no `gsap.ticker` via `useMotion().onTick` (único RAF do app), ~30 quadros/s, só com a cena à vista (IntersectionObserver) e aba visível. Auto-proteção: média do `dt` do ticker acima de 30 ms por 90 quadros congela a textura.
- Reduced motion e `?capture`: textura estática (t fixo 1,7). Sem WebGL (Canvas 2D de reserva): só o halo da lente, sem textura. `?bg=0` desliga a textura (comparação de custo). `?ht=0` desliga tudo.
- Ganchos de teste: `canvas[data-halftone]` ganha `data-ambient` (textura desenhada); `data-painted` continua significando "halo da lente desenhado".
- Evidência: `docs/evidence/halftone-bg/` (`scripts/halftone-bg-shots.mjs`, 7 checagens). Custo por quadro ainda não medido; Safari/Firefox/dispositivo real não testados.
