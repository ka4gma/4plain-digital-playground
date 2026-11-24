# Crítica de design (impeccable) e polimento — 2026-11-24

Método: dois avaliadores isolados (A: revisão de design com capturas e medidas em 1440 e 390; B: detector + medições de navegador). Sem PRODUCT.md/DESIGN.md no projeto: o código foi a autoridade; a identidade aprovada (Anton + Poppins, lime, lente) foi preservada. Nota de A: **23/32 (29/40 normalizado)**, especificidade 4/4 (autoral), contraste e acessibilidade 2,5/4.

## O que o detector achou
- 0 achados estáticos em `src`. Em DOM: 13 achados por largura, dos quais **verdadeiros**: 3 órfãs (straggler) e 1 kicker ("Etapa 1 de 4", padrão do projeto, fonte Figma). **Falsos positivos**: 4 `low-contrast` (o fundo lime da Connection é pintado no canvas; a razão real é 11,4:1) e 2 `organic-clip-path` (a onda decorativa).

## Corrigido nesta rodada
| Problema | Correção |
|---|---|
| Títulos apagados (contorno 1 px #666) quase ilegíveis sobre a textura | Contorno 1,5 px em `--ps-text-body` (#8a8a8a) em Works, Process e Capacidades; metadados do índice em `--ps-text-strong` |
| Texto pequeno (12 a 13 px) | Pisos de 14 px (`--fs-meta`, notas de Works, Process, Connection, Manifesto); rótulos curtos seguem em 12 px |
| Frases inteiras em caixa-alta com tracking (nota de Works e "Você aprova…" no mobile) | Frase normal; promessa de aprovação no mobile a 16 px/600 |
| Sem `text-wrap`; órfãs | `text-wrap: balance` em h1–h3 e `pretty` em p (`typography.css`) |
| Processo, etapa 4: título em 2 linhas colava na lista e a lista encostava na régua | Desktop ≥ 1024 px: uma linha a 88 px (antes do motivo, x = 760); tablet e mobile mantêm o desenho anterior |
| Cabeçalho montado 3× (3 landmarks "Principal", 15 paradas de Tab, salto de rolagem) | Cópias de Works e Process viram `secondary`: clicáveis com mouse/toque, fora do Tab e dos leitores de tela (`aria-hidden`, `tabindex=-1`) |
| Logo e "Voltar ao topo" abaixo de 44 px | `min-height: var(--ps-touch-min)` |
| Anel de foco das bandas de Works cortado nas laterais | `outline-offset: -3px` |

Verificado: tsc, eslint, 135 testes, axe 0 violações, `works-shots`, `process-shots`, `capabilities-shots`, `manifesto-shots`, `nav-motion-shots`, `texture-shots`, `m9-qa` sem falhas.

## Não corrigido (decisão ou copy do usuário)
1. **Lente de toque estacionada sobre conteúdo** (mobile cobre "AIN", "FALTA", corpo do Processo): a lente no mobile foi pedida pelo usuário; mudar a posição de repouso (zona livre ou some quando ociosa) é decisão de comportamento.
2. **Hero sem descritor** (o visitante só descobre o que o estúdio faz duas cenas depois) e vazio de ~45 % acima do título no mobile: exige uma linha de copy (`proposta`, precisa de aprovação).
3. **Capacidades sem equivalente de teclado** (peças só arrastáveis; 0 elementos focáveis): precisa de decisão de interação.
4. **Loops de Works** (> 5 s, sem botão de pausa; WCAG 2.2.2): suprimidos em movimento reduzido; falta um controle de pausa.
5. Processo: wireframe genérico (avatar e barras); "lente" no desktop e "lupa" no mobile; "Responde rápido por aqui" é promessa não verificável; imagens de Works em cinza no plano (curadoria).
6. Não verificado: contraste dos títulos em canvas por pixel, anel de foco sobre o canvas, leitor de tela real, métrica do fallback da Anton.

## Motion do 4PLAIN no Hero
`HeroWordWave.tsx`: o título entra como ondas subindo (1,7 s) quando o preloader abre a íris e some como ondas descendo ao rolar (0 a 85 % da altura). Só `clip-path`, nas duas camadas; movimento reduzido e sem JS deixam a palavra inteira. QA: `scripts/hero-word-shots.mjs` (12 checagens), capturas em `docs/evidence/hero-word/`.

## Lupa no toque (resolvido em 2026-11-24, pedido do usuário)
- Antes: no celular a lupa passeava sozinha sem parar (e retomava 1,5 s depois de soltar o dedo), cobrindo "AIN", "FALTA" e o corpo do Processo.
- Agora (`LensController.tsx`): o passeio é só uma **demonstração de 7 s**, uma vez por cena, na primeira vez que ela entra na tela (começa 1,2 s depois). Passado o tempo a lupa some e o texto fica inteiro; o dedo continua chamando a lupa (acima do dedo; segurar abre). Ao soltar, ela some e **não retoma** o passeio. Movimento reduzido e mouse: sem mudança.
- QA: `scripts/touch-lens-shots.mjs` (7 checagens, capturas em `docs/evidence/touch-lens/`); `mobile-lens-shots`, `manifesto-shots`, `process-shots` e os 135 testes passam. O `connection-shots` sem `EXPECT=full` falha de propósito agora, porque o servidor tem contato real configurado.

## Contato sem lente e cabeçalho preto no Hero (2026-11-24, pedido do usuário)
- **Lente some nos controles de contato** (Connection): o botão do WhatsApp/e-mail, os ícones com o @ do Instagram e "Voltar ao topo" levam `data-lens-hide`; ao passar o mouse, apertar ou focar por teclado nesses controles a lente encolhe a 0 e volta ao sair (`LensController.tsx`, `mouse.hide`). No toque não muda (a lupa só aparece segurando).
- **Cabeçalho do Hero preto** (o mesmo escuro da lente aberta), links e símbolo lime, grade em neutral-800; o painel do menu mobile também é preto. Tokens `--ps-header-line` e `--ps-panel` em `nav.module.css`.
- QA: `scripts/lens-hide-shots.mjs` (7 checagens), capturas em `docs/evidence/lens-hide/`; hero-wave, hero-word, nav-motion, m9-qa (axe), texture, mobile-lens, touch-lens, connection (`EXPECT=full`) e 135 testes passam.
- **Cabeçalho do Hero com pontos**: a mesma malha a 45° da lente aberta (cinza sobre o preto), deslizando um passo por ciclo (só `transform`; parada em movimento reduzido), numa camada `.dots` do `SiteNav` ligada só pelo token `--ps-header-dots` do Hero. Capturas em `docs/evidence/lens-hide/1440-hero-cabecalho.png`; 135 testes, axe e QAs do Hero passam.
- **Cabeçalho em onda em todas as cenas** (Hero, Works, Process): a barra preta pontilhada tem a borda de baixo em onda, com uma faixa lime-800 de 12 px acompanhando (a onda do fim do Hero, em escala menor), animada. `SiteNav` renderiza `.bar` e `.ribbon` (clip-path, quadro 0 do servidor); `HeaderWaves.tsx` reescreve os recortes a ~25 quadros/s só nos cabeçalhos à vista (mesmas funções de `wave-shape.ts`). Cópias da camada revelada não têm barra. Altura `--hh` (96 desktop, 64 mobile) + 32 px de onda. QA: `scripts/header-wave-shots.mjs` (11 checagens), capturas em `docs/evidence/header-wave/`; 137 testes, axe e os QAs das cenas passam.
- **Cabeçalho sem limite lateral** (pedido do usuário): a barra preta e a faixa lime-800 agora sangram até as bordas da tela (`left: 50%; width: 100cqw`), em vez de parar nos 1440 px do palco; a grade da barra segue as colunas do palco. Verificado em 1920 px (largura da barra = viewport nas 3 cenas, sem overflow): `docs/evidence/header-wave/1920-*.png`.

**Status (2026-11-24): aprovados pelo usuário:** lupa no toque, lente sumindo nos botões de contato, cabeçalho preto pontilhado, cabeçalho em onda animada e cabeçalho na tela inteira. Pendentes: descritor do Hero (copy), teclado em Capacidades, pausa dos loops de Works, URL do site, deploy (só com pedido explícito).

## Copy do Hero, SEO, preloader em onda e git (2026-11-24)
- **Copy do Hero** (fonte `usuário`): "Quer crescer? Precisa aparecer", sob o 4PLAIN, nas duas camadas; entra junto com a palavra (`data-hero-desc`).
- **SEO**: título "4PLAIN Studio | Design e comunicação para negócios", descrição com a frase do Hero, Open Graph e Twitter card, `googleBot` com `max-image-preview`, JSON-LD `@graph` (Organization + WebSite; `sameAs` só com o Instagram configurado; sem telefone nem e-mail), `manifest.webmanifest`, cache de 30 dias nas imagens de `/works`. **Falta `NEXT_PUBLIC_SITE_URL`**: sem ele o canonical e o sitemap saem vazios e a imagem Open Graph aponta para `localhost`; na Vercel o `metadataBase` cai no domínio de preview.
- **Preloader**: sem números; uma onda lime sobe pela tela escura no ritmo do carregamento real, enche a tela (cor do Hero) e uma segunda onda a levanta, mostrando o site (a palavra 4PLAIN entra em seguida). Crista lime-800; movimento reduzido: fade; sem JS: some pelo CSS. `scripts/preloader-shots.mjs` (9 checagens, `docs/evidence/preloader/`).
- **Git**: repositório criado e enviado (privado, `ka4gma/4plain-digital-playground`, ramo `main`). `.env.local`, `assets-src/`, `docs/evidence/` (QA reproduzível) e `.playwright-mcp/` ficam fora; o número do WhatsApp foi retirado dos docs. Commit com e-mail `noreply` do GitHub.
