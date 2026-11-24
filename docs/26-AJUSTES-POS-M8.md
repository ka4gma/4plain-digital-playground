# Ajustes pós-M8 (pedido do usuário, 2026-11-23)

Pedido: (1) o fundo do Hero na página toda, menos quando sobe a onda no final; (2) lente menor; (3) a lente diminui ou some sobre os cards de trabalho do início; (4) ao expandir a lente, revelar outro fundo em vez de só verde e linhas.

## O que foi feito

1. **Textura do Hero na página toda** (`PageTexture`, `halftone/gl.ts`): canvas WebGL fixo atrás das seções com a mesma malha de meio-tom em loop (cinza mais calmo, `#2b2b2b`, passo 9 px, ~30 quadros/s). Aparece conforme o Hero sai da tela (o Hero mantém a própria, com a fonte vazada). Seções Manifesto, Works, Process e Capabilities ficaram transparentes. A **Connection tem fundo próprio**: a textura não aparece nela nem quando a onda sobe. Os shaders do meio-tom foram movidos para `gl.ts` e são compartilhados. `?pt=0` desliga; reduced motion: quadro estático; auto-proteção congela abaixo de ~33 fps.
2. **Lente menor** (cerca de 25 % a menos; **desvio consciente do Figma**): Hero 220 → 170 (repouso) e 280 → 210 (sobre a palavra); lupa mobile 208 → 168; Works índice 420 → 300; obras 400/420/360 → 300/315/270; Process 300 → 240; Connection 400 → 300. Tokens em `figma/tokens.figma.json` (regerados por `npm run tokens`).
3. **Lente sobre as linhas de Works**: encolhe para 110 px sobre cada linha do índice (novo `lensHoverD` no `RevealScope`; `data-lens-hover-d`), voltando a 300 fora delas. Interpretei "cards de trabalho do início" como as linhas do índice de Works; o mock da obra continua aparecendo na janela menor.
4. **Fundo da lente aberta**: a camada revelada ganhou malha de pontos a 45° (olive sobre lime, passo 9 px) que desliza um passo por ciclo (só `transform`, só com a lente ativa), um brilho suave e uma vinheta; as **linhas de grade somem na lente** (`--ps-hairline` transparente na camada revelada, em `src/styles/modes.css`). Connection (lente escura) e Bio têm as próprias cores/fundo.

## Verificado

- `tsc`, `eslint`, 120 testes, build; `scripts/texture-shots.mjs` (10 checagens: textura invisível no topo e visível nas 4 seções, fora da Connection, lente 170/210, fundo da lente aberta); regressão Works (30), Process (25), Capabilities (16), Manifesto/Hero (17), Connection (12), nav-motion (9) PASS. Capturas em `docs/evidence/texture/`.

## Limites

- **Custo**: agora há um segundo canvas WebGL do tamanho da viewport animando a ~30 quadros/s além do Hero; não medido (o headless é por software); só há a auto-proteção.
- A textura da página fica atrás de todo o texto das seções: o texto cinza do Manifesto perde um pouco de contraste local (os pontos são `#2b2b2b` sobre `#050505`); contraste não remedido.
- As faixas do cabeçalho da navegação ficaram transparentes no plano (a textura passa por baixo); no Hero os pontos continuam excluídos sob a navegação.
- Na obra aberta (Bio) o fundo continua cheio (olive), sem textura.
- Não testados: Safari, Firefox, aparelho real, toque.

## Revisão (mesmo dia): lacunas na textura e indicador de rolagem

- **Lacunas**: a textura do Hero tinha buracos (faixa do menu e do indicador excluídas; "vales" da onda sem pontos). Agora não há exclusões e o shader tem piso de raio (`0,32 + 0,68·f²`, em `halftone/gl.ts`, vale também para a textura da página): a malha cobre o quadro inteiro, exceto a fonte (vazada de propósito).
- **Camadas**: o canvas do Hero passou para `z-index: -1` dentro do escopo da lente, abaixo da camada plana: logo, menu e textos ficam legíveis sobre os pontos (antes os pontos cobriam o logo e os links).
- **Indicador "Scroll para explorar" removido por completo** (texto, seta e CSS; o texto saiu de `content.pt-br.ts`). Fica sem nenhum indicador. Não foi adicionado motion substituto. `scripts/qa-v3.mjs` (QA antigo da V3) ainda tem checagens desse indicador e não deve mais ser usado.
- Verificado: 120 testes, `halftone-bg-shots` (7), `texture-shots` (10), Manifesto/Hero (17), navegação (9), Works (30), Process (25). Capturas `docs/evidence/texture/hero-*-sem-lente.png`.

## Mobile sem lente (pedido do usuário) — REVERTIDO, ver abaixo

- Até 767 px (`breakpoint === 'mobile'`) o `LensController` não liga: sem `html.lens-on`, sem anel, sem lupa, sem varredura automática; as camadas reveladas ficam ocultas (`display: none`), então a página é o estado plano. `html[data-lens-ready]` vale `off` (marcador para QA). Desktop e tablet (≥ 768 px) seguem com lente.
- Consequências no mobile: sem halo de meio-tom em volta da lente (a textura de fundo continua); o Manifesto acende só pela rolagem (a dica "Na lupa, o texto já aparece aceso." foi ocultada, o texto continua em `content.pt-br.ts`); o Process não mostra a prévia do resultado; Works abre as obras por toque como antes.
- Verificado: `scripts/mobile-nolens-shots.mjs` (7 checagens: 390 sem lente em todas as cenas, dica oculta, Works abre por toque, desktop e tablet com lente); 120 testes e todos os QAs de cena seguem PASS (os scripts passaram a esperar `lensReady` qualquer valor, não só `1`). Capturas em `docs/evidence/mobile-sem-lente/`.
- Não testado em aparelho real; o corte é por largura de viewport (um celular girado acima de 767 px volta a ter lente).

### Reversão: lente de volta no mobile (pedido do usuário)

A retirada da lente no mobile foi **desfeita** a pedido do usuário. O `LensController` volta a ligar em todas as larguras, a dica "Na lupa, o texto já aparece aceso." do Manifesto volta a aparecer, e `html[data-lens-ready]` vale `1` de novo. O script `mobile-nolens-shots.mjs` foi trocado por `scripts/mobile-lens-shots.mjs` (390: lente ligada, varredura com Ø 168, lupa ~144 px acima do dedo, dica visível). A lupa mobile continua com o tamanho reduzido (168 px) do ajuste de lente menor.

## Textura única e onda no fim do Hero (2026-11-24)

- `PageTexture` passa a usar a mesma cor, amplitude e passo do fundo do Hero (`AMB_RGB`, `AMB_AMP` em `gl.ts`; passo 8 px a 1440, proporcional à palavra). Governador: antes congelava; agora desce a ~15 quadros/s (`data-slow`) e só congela se o app seguir lento (`data-frozen`).
- Onda da Connection espelhada na vertical, só a faixa lime-800, fechando o Hero por baixo (`HeroLayer.tsx`, `hero.module.css`): 170 u no desktop, 80 u no mobile; nas duas camadas; decorativa (`aria-hidden`).
- QA: `scripts/hero-wave-shots.mjs` (onda nas duas camadas, sem overflow, textura em movimento) e `scripts/texture-shots.mjs`; capturas em `docs/evidence/hero-wave/`. Pendente: aprovação visual do usuário.

### Hero lime com onda animada (2026-11-24, pedido do usuário)

- Hero agora é lime (como a Connection), título e símbolo pretos e opacos (fim do 60 %: resolve o contraste do Hero), textura de pontos olive (`--ps-ambient`, lida por `HalftoneWord`; `parseColor` aceita `#rrggbb` porque o minificador reescreve `rgb()`). A lente revela o escuro (olive-950, texto lime), no padrão `revealed-lime` do Figma. Régua inferior removida.
- A onda da Connection, espelhada (lime em cima, escuro embaixo), fecha o Hero e **anda**: `wave-shape.ts` gera o recorte (`clip-path: polygon`) da seção `#topo` e da faixa lime-800 (`HeroWave`, ~25 quadros/s no gsap.ticker, só com o Hero à vista; movimento reduzido e `?capture` ficam no quadro do servidor). Só `clip-path` anima. O recorte também corta cliques abaixo da onda (a lente fica só no Hero).
- `PageTexture` fica sempre ligada (aparece sob a onda do Hero). Capturas: `docs/evidence/hero-wave/`; QA: `scripts/hero-wave-shots.mjs`. Testes: 133 passam (`wave-shape.test.ts` novo).
- Assets reais de Works: exportados para `assets-src/figma-raw/` (ver `assets-src/SOURCES.md`); integração à cena Works ainda não feita (aguarda a aprovação do Hero).

### Works com páginas reais em loop (2026-11-24, pedido do usuário)

- Os mocks CSS/SVG de `WorkMock` foram trocados por imagens reais exportadas do Figma (`public/works/*.webp`, origem em `assets-src/SOURCES.md`, **direitos não verificados**). Plano = página em cinza apagado; lente = cores.
- Loop só com `transform`: Método Eixo, Bicho de Casa e Personal Trainer fazem passeio de câmera (página inteira → trecho do texto → trecho da imagem → volta; 16–18 s); Personal Trainer mobile dá zoom no rosto; a Bio rola a página inteira (14 s). `prefers-reduced-motion`: quadro parado. Na prévia do índice o loop só roda na obra ativa.
- QA: `scripts/works-loop-shots.mjs` (imagem carregada, animação rodando, capturas em `docs/evidence/works-loop/`) e `scripts/works-shots.mjs` (30 checagens PASS). Pendente: aprovação visual; o celular do Personal Trainer continua sobrepondo de leve o fim do texto (layout do Figma).

**Status (2026-11-24): Hero lime com onda animada e Works com páginas reais em loop aprovados pelo usuário.** Pendências: confirmar origem e direitos das imagens de `public/works` antes de qualquer publicação; contato real; deploy só com pedido explícito.

### Contato e imagens (2026-11-24)

- Canais reais em `.env.local` (WhatsApp 55…, e-mail, Instagram): `npm run check:contact` passa (3 canais); build com as variáveis renderiza os 3 canais (`connection-shots` `EXPECT=full` PASS; links `wa.me` e Instagram no HTML; e-mail montado só no clique). Mensagem pré-preenchida do WhatsApp não informada: link sem texto. Os links não foram abertos (G3 só testado até o HTML).
- Imagens de Works: uso autorizado pelo usuário ("pode usar as imgs"); registrado em `assets-src/SOURCES.md`. Direito perante terceiros segue com o usuário.
- Pendente: URL final do site; repetir as variáveis na hospedagem; mensagem do WhatsApp (opcional).
