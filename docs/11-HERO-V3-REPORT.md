# Relatório Hero V3: refinamento da lente, do cabeçalho e da navegação

Status: **aprovado pelo usuário em 2026-11-18**. Pendências §6 seguem abertas (medir GPU real, janela do P). M2 não iniciado.

Data: 2026-11-18. Escopo: só o Hero. Sem M2, sem deploy, sem dependências novas, Figma não tocado.
Legenda: **[F]** medido/observado · **[H]** hipótese · **[R]** recomendação.

## 1. O que mudou

**Removido** (plano e revelado): texto “Passe o cursor pela página…”, “Toque e arraste. Segure para abrir.”, indicador “ROLE” e o símbolo 4P gigante. O logotipo 4P do cabeçalho foi preservado.

**Indicador de scroll novo:** “SCROLL PARA EXPLORAR” + seta, alinhado à margem direita da grade (esquerda no mobile). A seta desce 7 px e volta em 2,4 s (`ease-in-out`, infinito), com opacidade 0,45 → 1. Pausa quando o Hero sai da tela (`data-lens-visible=false`) e fica estática em reduced motion. Texto com `source: usuário`.

**Cabeçalho:** fundo `#050505` permanente, links lime `#cbd32f` (token `--ps-nav-link`), Poppins, mesma grade de colunas desenhada no fundo do cabeçalho. Na camada revelada os links são `#050505` sobre a lente lime (token `--ps-nav-link` por modo).

**Lente × links (obrigatório):**
- A lente é um recorte real. Como a camada revelada tem o link em `#050505`, **o texto fica preto exatamente onde a lente passa**, no mesmo quadro do recorte (sem atraso, sem transição de cor, sem flicker). Quando a lente sai, o recorte deixa o texto e ele volta ao lime.
- Em paralelo, o mesmo tick testa a **interseção elipse × retângulo** de cada link (`ellipseHitsRect`, geometria idêntica à do recorte, histerese de 6 %) e grava `data-lens-over` no link da camada plana. Mesmo RAF, mesmo sistema de coordenadas, nenhum listener novo além dos que já existiam.
- **Decisão minha, não pedida:** ao pairar sobre um link a lente o **enquadra** (centraliza nele, raio = metade da maior dimensão + 30 px, mín. 48). Sem isso, a lente de repouso (Ø320) cobre três links ao mesmo tempo e “os demais continuam verdes” seria impossível. O mesmo vale para o foco de teclado.
- Cliques e teclado: a camada revelada continua `pointer-events: none`, `aria-hidden` e `inert`; links reais só na camada plana.

**Bug corrigido nesse caminho:** o cabeçalho tinha `z-index: 3` dentro do escopo e ficava **por cima** da camada revelada. A lente nunca cobria os links (o texto cinza aparece sobre o lime na captura “antes”). Agora `.plain` (z 0) < `.revealed` (z 1) < sobreposição (z 5).

**Lente:**
- Proporção: em larguras < 1440 o raio de repouso/hover escala com a composição (mín. 0,62×).
- Onda: o símbolo gigante saiu, então a janela do P e as sete curvas passaram a existir como **campo de sete curvas da cúbica 17:3** (`WaveField`), só na camada revelada, atrás das letras em ink. As letras já seguiam essa onda; agora a lente mostra a estrutura que elas cavalgam. Amplitude ×2,4 no desktop para a curvatura ser legível dentro da janela.
- Profundidade: o campo desliza contra o movimento da lente (4 % em x, 3 % em y) e o efeito some ao abrir (> 260 px de raio).
- Abertura e fechamento: molas distintas, abrir mais macia (k 150, c 21), fechar mais rápida (k 260, c 34).
- Removidos os 4 ticks do anel (não carregavam informação). Mantidos: anel de 2 px, ponto, haste do toque.
- Ampliação de 5 % **mantida**: sem diferença mensurável no tick e dentro do ruído no quadro (§4).

## 2. Arquivos alterados

`figma/tokens.figma.json` (+ `nav-link`, `header-bg`, molas `lensOpen`/`lensClose`) → regenerados `src/styles/tokens.css`, `src/motion/tokens.generated.ts`.
`src/data/content.pt-br.ts`, `src/lib/wave.ts` (`waveFieldPaths`), `src/features/scenes/entrance/{HeroLayer,WaveField,symbol}.tsx`, `hero.module.css`, `symbol.module.css`, `src/features/nav/{SiteNav.tsx,nav.module.css}`, `src/features/lens/{LensController.tsx,lens.module.css,engine/clip.ts}`, `src/features/cursor/{LensCursor.tsx,cursor.module.css}`.
Testes: `tests/unit/{content,lens-engine}.test.ts`. Scripts: `scripts/{v3-shots,qa-v3}.mjs`, correção de lint em `qa.mjs`.
Evidências: `docs/evidence/v3/{before,after,compare}/`, `qa-v3-report.json`, `perf-report.json`.

## 3. Testes

- `npm run check`: typecheck, lint e **51 testes** passando (inclui `ellipseHitsRect`).
- `scripts/qa-v3.mjs`: **33/33** em produção: remoções, indicador animado (e estático em reduced motion), cores `#050505`/`#cbd32f`/Poppins, lente sobre cada um dos 4 links (só o link sob a lente liga), saída, movimento rápido, **cliques nos 4 links com a lente em cima**, vibração de 1 px na borda (≤ 3 mudanças em 40), teclado (com e sem reduced motion), mobile (lupa sobre “Menu”, saída, indicador dentro da grade), 1024 e 768 sem overflow.
- `scripts/qa.mjs` (regressão M1): **43/43**. RAF único mantido.
- Capturas: 1440, 1024, 768 e 390 (repouso, lente sobre a palavra, sobre cada link, entre links, aberta no toque), antes e depois.

## 4. Desempenho

[F] Headless shell, raster por software, produção, 4 s de movimento (números só comparam cenários):

| Cenário | FPS | quadro méd/p95 (ms) | tick méd/p95 (ms) |
|---|---|---|---|
| Repouso | 60 | 16,7 / 18 | 0,19 / 0,3 |
| Sem ampliação | 60 | 16,7 / 18 | 0,22 / 0,3 |
| Hover Ø400 | 60 | 16,7 / 18 | 0,15 / 0,2 |
| Aberta Ø1800 | 37 | 27,1 / 35 | 0,21 / 0,4 |
| Aberta Ø1800, sem ampliação | 38 | 26,3 / 34 | 0,22 / 0,4 |
| 3 camadas | 53 | 18,7 / 24 | 0,27 / 0,5 |
| CPU 4×, repouso | 60 | 16,7 / 20 | 0,80 / 1,2 |
| CPU 4×, aberta + governador | 41 | 24,3 / 37 (degrau 3) | 0,77 / 1,4 |
| Mobile 390 aberta, CPU 4× | 60 | 16,7 / 19 | 0,84 / 1,6 |

- Custo do teste de interseção dos links: o tick subiu de ≈ 0,14 para ≈ 0,19 ms. Nenhuma tarefa longa, heap 5 a 6 MB.
- **Regressão encontrada e resolvida:** o deslocamento do campo de ondas custava +11 a +14 ms com a lente aberta (software). Corrigido: some ao abrir, `transform` é removido (não `translate3d(0)`) e o recorte é comparado por string. Depois da correção, campo de ondas, `z-index` e fundo do cabeçalho medidos um a um em A/B alternado: nenhum custa algo mensurável.
- **Ressalva:** Ø1800 está em 27 ms nesta sessão contra 17 ms em M1. O A/B descarta as mudanças da V3; [H] variação da máquina entre sessões (não tenho o build anterior para comparar na mesma hora). **Não consegui medir GPU real**: o painel do navegador do app estava oculto e o RAF caiu para 1 Hz. [R] medir no navegador do app com o painel visível antes de aprovar.
- JS inicial da home: 212,1 KB gzip (orçamento 260 KB).

## 5. Comparação visual

Em `docs/evidence/v3/compare/`: `header-lens-crossing-after.png` (lente sobre cada link e entre dois links), `header-before-after.png`, `side-1440-*.png`, `side-1024.png`, `side-768.png`, `side-390.png`. Contraste: preto `#050505` sobre lime `#cbd32f` ≈ 12:1; lime sobre `#050505` idem. Hierarquia: palavra em contorno, lente e frase sustentam a composição; o canto superior direito ficou vazio por decisão.

## 6. Problemas e decisões em aberto

1. **Interpretação do símbolo/janela do P:** removido o símbolo gigante, a janela interna do P e a haste que cruza a palavra deixaram de aparecer na lente. A lente usa as sete curvas e a distorção das letras. Se você quer a janela do P (contraforma do glifo) revelada, preciso de uma decisão de desenho.
2. **“Texto muda para preto”:** implementado por recorte, então um link só parcialmente coberto fica metade preto, metade lime. Trocar o link inteiro para preto quando a lente o toca deixaria a metade descoberta ilegível (preto sobre preto).
3. **Enquadramento do link** (decisão minha) e remoção dos ticks: reverter é simples se não agradar.
4. **Mobile 390:** com o símbolo fora, há um vazio vertical grande entre a palavra e a frase. É espaço negativo intencional, mas vale olhar no aparelho.
5. **768 com toque:** a lupa (Ø208) é maior que o espaçamento dos links e escurece vizinhos.
6. **Limitações herdadas de M1:** arrasto vertical depois de abrir cancela a lente no toque; reduced motion mostra a lente só ao pressionar/focar/tocar.
7. **Não testado:** aparelho de toque real, Safari/Firefox, leitor de tela, axe-core, Lighthouse, pausa da seta fora da tela (a página ainda é um Hero só, não rola).
