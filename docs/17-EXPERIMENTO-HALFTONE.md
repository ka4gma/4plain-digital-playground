# Experimento 03 — meio-tom (halftone) na fonte, no lugar das ondas

Status: experimento isolado. Não integrado ao app aprovado. Sem deploy.

## O que é
Página `docs/spikes/wave-shader/halftone.html` (servida em `http://127.0.0.1:3300/demo/halftone.html` por `serve-demo.mjs`). Réplica do Hero sem ondas. O 4PLAIN fica como no app aprovado (preenchimento ink, contorno hairline). Quando o cursor passa sobre a fonte, dentro de uma lente a fonte vira meio-tom lime.

## Referência
[F] Halftone Pro (Interface Studio, Framer Marketplace, paga): pontos animados a partir de imagem; formas Circle/Square/Diamond/Bar; lente de cursor com raio, inchar, empurrar e revelar. Só a página de venda foi vista. O código do componente não foi baixado nem lido. [R] Implementação própria, só os princípios.

## Como funciona
- Cobertura da fonte: `fillText` da mesma Anton, mesma posição do `<h1>` (linha de base lida de um `inline-block` vazio). Alinhamento conferido com `?dbg=1`.
- Malha de pontos a 45° (clássica), cobertura média por célula (3×3 amostras), calculada uma vez (e ao mudar o passo).
- Por quadro, só os pontos dentro do raio da lente: raio do ponto ∝ √cobertura × falloff (miolo quase sólido, borda de pontos pequenos).
- Inchar: a malha se abre 20 % em torno do cursor. Empurrar: arrasto pela velocidade do cursor. Pulsar: cada ponto respira com fase própria.
- A fonte DOM some dentro da lente por `mask-image` radial e volta na borda.
- Canvas 2D, um RAF, DPR ≤ 1,5, `aria-hidden`. A `<h1>` continua no DOM (sem JS o Hero é o aprovado). Reduced motion: lente sem easing, sem pulsar, sem arrasto, sem percurso.

## Controles
Largura 1440/390, forma (círculo, quadrado, losango, barra), passo, empurrar, percurso automático, reduced motion. URL: `?w=390 &s=square|diamond|bar &p=10 &tour &rm &dbg`.

## Medido (headless, JS apenas)
0,4–1,0 ms por quadro, 400–1100 pontos por quadro. Sem GPU. Console limpo. Evidências em `docs/evidence/halftone/`.

## Decisão (usuário)
O meio-tom fica só na fonte. Não convive com a lente DOM do app. Integração ao app ainda não autorizada.

## Limites
- Só a fonte 4PLAIN. Tagline e links não recebem o efeito.
- `mask-image` é reescrita por quadro (ok no spike, a medir antes de integrar; no app seria `clip-path` no RAF único).
- Não testado: Safari, Firefox, toque real.
