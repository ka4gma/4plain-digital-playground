# M2: Preloader + íris (relatório)

Data: 2026-11-21. Escopo: só M2 (preloader com progresso real e íris de abertura). Sem deploy, sem dependências novas, Figma não tocado. `TransitionLayer`, `openProject` e `wave.ts` ficam para as cenas que os usam (M4, M7).

Fonte visual: Figma `212:112` (Carregando 64%) e `212:118` (Íris abre).

## O que foi feito
- `src/features/preloader/Preloader.tsx`, `preloader.module.css`, `progress.ts`; montado em `src/app/page.tsx`; copy em `content.pt-br.ts` (`preloader.status`, source `figma`).
- **Estado em CSS desde o primeiro quadro:** o overlay vem no HTML do servidor (preto, disco lime de 300 px com o contador em Anton, trilho de 400 px com barra de 3 px, "Carregando fontes e imagens"). O JS só sincroniza.
- **Progresso real:** fontes 70 % (todas as faces declaradas são carregadas de fato com `FontFace.load()`), imagens 15 % (sem imagens, o peso vai para as fontes), `load` da página 15 %. O número mostrado persegue o alvo com suavização, nunca volta e anda no máximo a 1,6/s (tudo em cache não pula de 0 a 100 num quadro). Limite de 4 s: passado isso vai a 100.
- **Sequência:** contador → o disco lime cresce até cobrir a tela (700 ms, `transition`) → a tampa lime abre um furo circular que revela o Hero (1200 ms, `scene`; `clip-path: path(evenodd)` animado no `gsap.ticker`) → overlay removido.
- **Reduced motion:** sem disco crescendo nem íris; contador segue o alvo e um fade de 200 ms.
- **Sem JS:** `<noscript>` esconde o overlay. **JS que não chega:** failsafe de CSS esconde em 6,5 s (4 s do contador + íris).
- Durante o preloader: rolagem travada (`overflow: hidden` + `lenis.stop()`), devolvida no fim ou ao desmontar.
- Pular: `?preloader=0`, `?debug`, `?capture` (os scripts de QA usam).

## Verificado
- Typecheck, ESLint, 66 testes (10 novos de progresso e íris), build de produção.
- `scripts/preloader-shots.mjs` (11 checagens): 1440 e 390 terminam (~3,4 s em headless); contador monótono e chega a 100; reduced motion termina em ~0,65 s sem íris; depois da íris o overlay fica oculto, a rolagem volta e a lente + meio-tom funcionam; `?preloader=0` pula; sem JS o overlay fica `display:none` e o h1 segue acessível; o HTML do servidor já traz o preloader; console limpo.
- Capturas em `docs/evidence/m2-preloader/`: carregando, íris com furo de 164 px sobre o Hero, Hero depois.
- Comparação com o Figma: carregando e íris no mesmo arranjo; o furo mostra o Hero atual (sem o retrato do Figma original).

## Bug achado e corrigido no caminho
O disco, já lime em tela cheia, ficava por cima da tampa e escondia o furo (a captura mostrava tudo lime). Agora o grupo do disco é ocultado quando a tampa assume.

## Não verificado / limites
- Tempo total ~3,4 s em headless; a íris em si (1,9 s) é a especificação, o contador mínimo (~1 s) é escolha minha. Posso encurtar. [R] avaliar com você.
- O easing é `expo.inOut`/`expo.out` do GSAP (aproxima as curvas do sistema `cubic-bezier(.87,0,.13,1)`); não há CustomEase instalado.
- Disco cresce do próprio centro (um pouco abaixo do centro da tela) e o furo abre do centro da tela, como no Figma.
- Não testei Safari, Firefox, aparelho real nem rede lenta de verdade (o limite de 4 s foi só lido no código e testado em unidade).
- O preloader roda a cada carregamento completo da página (não há "só na primeira visita").
