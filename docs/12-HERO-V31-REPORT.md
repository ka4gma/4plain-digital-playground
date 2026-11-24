# Hero V3.1: janela do P (proposta), links sem enquadramento, lupa do tablet

Data: 2026-11-18. Escopo: só o Hero. Sem M2, sem deploy, sem dependências, sem Chromium novo.
Status: itens 2, 3 e 4 implementados e medidos. **Item 1 (janela do P) só tem proposta; aguarda aprovação.**

## 1. Janela do P: proposta (não implementada)

Imagens em `docs/evidence/v31/proposta/` (`proposta-comparativo.png`: lente sem proposta, A, B, C).

Geometria disponível sem restaurar o símbolo: o **P da própria palavra 4PLAIN** repete a relação do logotipo (haste à esquerda, contraforma à direita). Nada de logotipo duplicado, nada muda na palavra em contorno da camada plana.

| | Ideia | Resultado no teste |
|---|---|---|
| A | Contraforma do P vira janela ink com as 7 curvas lime | Só 41 × 107 px a 1440: as curvas ficam quase retas; o recorte estático **desalinha** quando as letras cavalgam a onda |
| B | Haste: faixa vertical ink, na linha da haste do P, com as curvas | Lê-se como uma barra solta; também **desalinha** com a letra |
| **C (recomendada)** | **O glifo P inteiro (haste + bojo) é a janela**: dentro dele as 7 curvas aparecem em lime sobre ink; fora, a contraforma e o resto da lente mostram as mesmas curvas em ink sobre lime | Alinha sempre, porque o recorte é o próprio glifo (`background-clip: text`) e acompanha deslocamento e rotação |

Por que C: as sete curvas passam a ser **uma só onda que se inverte ao atravessar o P** (ink sobre lime fora, lime sobre ink dentro). A contraforma continua sendo o furo do glifo por onde a onda “de fora” aparece; a haste é a vertical do P que “perfura” a palavra. É sutil: só aparece quando a lente cobre o P.

Implementação prevista (só no P da camada revelada): fundo de duas camadas no `<span>` da letra (SVG com as sete curvas nas coordenadas do campo + cor ink), `background-clip: text`, posição calculada com a posição da letra e contrapondo o `--dy` para as linhas ficarem contínuas com o campo. O deslocamento de profundidade do campo passa a valer também para o P (mesma variável). Custo esperado: um fundo por frame só quando a lente cobre o P; medir antes de fechar.

Decisões que preciso de você: aprovar C; e se o campo de profundidade (parallax) deve continuar ou parar quando a lente está sobre o P.

## 2. Links sem enquadramento (feito)

- Removido o enquadramento do mouse: a lente segue o cursor e mantém o raio de repouso (checagem: posição ±2 px do cursor, raio 160 a 1440).
- Teclado mantém o encaixe no link focado (não há cursor; sem isso o foco não teria lente). Raio ajustado ao link.
- A inversão do texto é só da máscara. Para a borda ser precisa, a cópia do link na camada revelada recebe contra-translação e contra-escala (1/1,05) a cada quadro, quando a lente está perto dela. Resultado medido: o texto revelado coincide com o plano em ≤ 0,6 px nos 4 links; capturas mostram a palavra cortada no meio pela borda (ex.: “PROC|ESSO”) com as duas metades legíveis.
- Cliques: 4/4 com a lente em cima. Sem flicker: ≤ 3 mudanças de estado em 40 vibrações de 1 px.

## 3. Tablet 768 (feito)

- Lupa com Ø ≈ 104 px (raio = folga entre o centro de um link e o vizinho − 2 px, calculada da geometria real do cabeçalho). Só é aplicada quando os 4 links estão visíveis; no mobile 390 segue Ø208.
- QA: em 768, a lupa sobre cada link liga só aquele link (4/4). Ponto central escondido na lupa do tablet porque tapava a letra do link; a haste continua indicando o toque.
- Trade-off: Ø104 é pequeno diante da palavra enorme do tablet. Um diâmetro maior escurece os links vizinhos. Se preferir lupa maior com vizinhos parcialmente escurecidos, é um valor.

## 4. Performance e QA

GPU real (navegador do app, painel visível, 145 Hz, viewport 1630 × 905, eventos de ponteiro sintéticos, governador off):

| Cenário | FPS | quadro méd / p95 / máx (ms) | tick (ms) |
|---|---|---|---|
| Repouso | 139 | 7,2 / 10 / 22 | 0,18 |
| Varrendo o cabeçalho | 139 | 7,2 / 10 / 49 | 0,17 |
| Aberta Ø1800, ampliação 5 % (2 rodadas) | 87 e 93 | 11,5 / 18 e 10,7 / 16 | 0,18 |
| Aberta Ø1800, sem ampliação (2 rodadas) | 118 e 125 | 8,5 / 12 e 8,0 / 13 | n/d |

- Ampliação de 5 % custa ≈ 3 ms por quadro com a lente aberta em GPU real; em repouso não é mensurável. Segue acima de 60 FPS, mas o p95 aberto (16 a 18 ms) está no limite de 60 Hz; o governador desliga a ampliação sozinho se piorar. [R] manter.
- Software + CPU 4× (headless): repouso 60 FPS (p95 21 ms); aberta 34 a 35 FPS, governador no degrau 3; tick 1,0 a 1,2 ms (subiu de ~0,8 pelo alinhamento das cópias dos links).
- Reduced motion: QA com `reducedMotion` passa (seta parada, lente estática ao pressionar/focar, link focado liga só ele).
- Testes: `qa-v3.mjs` 47/47, `qa.mjs` 43/43, `npm run check` verde.
- Larguras revisadas por captura: 1440, 1024, 768, 390.

## 5. Arquivos

`src/features/lens/LensController.tsx`, `src/features/nav/SiteNav.tsx`, `scripts/{qa-v3,v31-shots,perf}.mjs`. Evidências: `docs/evidence/v31/{after,proposta}/`, `perf-report.json`.

## 6. Limitações

Aparelho de toque real, Safari, Firefox e leitor de tela não testados. GPU medida só em um monitor e viewport.
