# M3: Manifesto (relatório)

Data: 2026-11-21. Escopo: só M3. Sem deploy, sem dependências novas, Figma não tocado.
**Status: aprovado visualmente pelo usuário em 2026-11-21.**
Fonte visual: Figma desktop `213:120` (12 %), `213:149` (55 %), `213:160` (100 %); mobile `219:256` (20 %), `219:277` (100 %).

## O que foi feito
- Cena nova abaixo do Hero: `src/features/scenes/manifesto/{Manifesto.tsx, ManifestoLayer.tsx, ManifestoScrub.tsx, progress.ts, manifesto.module.css}`, montada em `src/app/page.tsx`. Copy em `content.pt-br.ts` (`manifesto`, todas `figma`; `a11y.manifestoLabel` = `proposta`).
- **Texto:** "TODO NEGÓCIO TEM VALOR. POUCOS SÃO VISTOS POR INTEIRO. A 4PLAIN FECHA A DISTÂNCIA ENTRE O QUE VOCÊ FAZ E O QUE O CLIENTE PERCEBE." Anton 112/110 (desktop) e 48/48 (mobile). Apagado `#666`, aceso `#f5f5f5`, destaques lime (VALOR., VISTOS, 4PLAIN).
- **Palavras por scrub:** a palavra i acende em [i/25, (i+1)/25] do progresso: 12 % = 3 palavras (até TEM), 55 % = 14 (até DISTÂNCIA), 100 % = 25, como nos quadros. Só opacidade anima: cada palavra tem uma sobreposição `::after` (mesmo texto, tom aceso) com `opacity: var(--lit)`; `/ ''` evita leitura dupla por leitor de tela.
- **Pin:** `<section>` alta (4 viewports) com a cena `sticky`; ScrollTrigger (carregado sob demanda) só entrega o progresso; os últimos 10 % são repouso com tudo aceso antes de soltar.
- **Trilho de progresso:** preenche de baixo para cima (como no Figma: y = 836 − altura), `scaleY`.
- **Lente = leitura antecipada:** `RevealScope` + `LensController` da própria cena; dentro da lente o texto aparece aceso (olive sobre lime) com o scroll em 0 %.
- **Dica:** "Dentro da lente, o texto já aparece aceso. A rolagem acende o resto." (desktop) e "Na lupa, o texto já aparece aceso." (mobile, caixa-alta), ambas do Figma.
- **Composição inteira cabe na viewport:** `--u = min(largura/1440, altura/900)`, centrada. Mobile só pela largura.
- **Progressivo:** sem JS ou com reduced motion o texto fica todo aceso e sem pin. `?mp=0.55` fixa o progresso (capturas/QA).
- `RevealScopeProps.className` aceita `undefined` (tsconfig com `exactOptionalPropertyTypes`).

## Verificado
- Typecheck, ESLint, 78 testes (12 novos: progresso, destaques, marcação das duas camadas), build de produção.
- `scripts/manifesto-shots.mjs` (17 checagens): estados 12/55/100 % com 3/14/25 palavras; seção de 3600 px (pin); rolagem real com acendimento monótono e cena presa no topo em todo o percurso; fim da rolagem tudo aceso; lente ativa (camada revelada `aria-hidden` + `inert`); mobile 20/100 % (5/25 palavras); sem rolagem horizontal; reduced motion sem pin; sem JS texto completo e seção nomeada; Hero (lente + meio-tom) intacto; console limpo.
- Contraste: apagado #666 sobre #050505 ≈ 3,5:1 (passa em texto grande); aceso #f5f5f5 e lime com folga; dica #8a8a8a ≈ 5,9:1.
- Capturas em `docs/evidence/m3-manifesto/`.

## Bug achado e corrigido
A sobreposição acesa saía ~28 px acima do texto base (palavra `inline` ancorava a sobreposição no topo da área de conteúdo da fonte, não da linha de 110 px): aparecia um "fantasma". Palavra agora `inline-block`.

## Não verificado / limites
- Comparação com o Figma por captura lado a lado, não por pixel. A quebra de linha mobile bate com a do Figma nas duas primeiras linhas; não medi o resto em px.
- Altura do pin (4 viewports, ~100 px de rolagem por palavra a 900 px) é escolha minha; ajustável em `.pin[data-scrub='on']`.
- O tamanho da lente aqui é o do Hero (220/280 px), não os 360 px do Figma do Manifesto.
- Lenis + pin + barras do iOS e Safari/Firefox/aparelho real: não testei.
- Os links da navegação ainda apontam para âncoras que não existem (#trabalhos etc.); `#manifesto` existe mas não está no menu.
