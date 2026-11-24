# Experimento 01: campo de deformação da onda 4plain (shader próprio)

Data: 2026-11-18. Protótipo isolado em `docs/spikes/wave-shader/` (`wave-field.js` + `index.html`, sem dependências, sem build). **Nada do app foi tocado**: sem integração, sem Figma, sem publicação, sem instalação. Servidor local de teste já encerrado.
Legenda: **[F]** medido ou observado · **[H]** hipótese · **[R]** recomendação.

## 1. O que foi construído

Shader WebGL próprio, um canvas, que desenha as **sete curvas da cúbica 17:3** (P0 (0, 20.78), P1 (360, 92.78), P2 (1080, −51.21), P3 (1440, 20.78)) e as deforma **com a própria onda**:

- A cúbica é invertida para y(x) (Newton, x(t) é monotônica), tabelada numa textura 512 × 1 (16 bits em RG) e lida pelo shader. É a única primitiva: sem simplex noise, sem gradiente de cor.
- **Deformação**: três leituras da mesma onda, em escalas e fases diferentes (em y, em x, na diagonal), deslocam o domínio. Resultado orgânico, mas sempre reconhecível como a onda.
- **Profundidade óptica**: duas camadas (frente em lime, fundo em lime-800 mais lenta e fina), peso e intensidade crescem de cima para baixo (as linhas de baixo ficam “mais perto”), halo curto na linha, alívio de sombra no lado de baixo dentro da lente.
- **Lente** (uniformes: centro, raio, fase): dentro, a paleta inverte (lime com linhas ink), há ampliação no centro e a deformação **relaxa até a onda original** (a lente “revela” a estrutura); fora, o campo é empurrado ao redor da lente como sob uma superfície. A fase das curvas acompanha a posição da lente (mesma regra das letras no Hero).
- Paleta fixa: `#050505`, `#121404`, `#cbd32f`, `#696d18`.

Requisitos: um canvas por campo; DPR ≤ 1,5; pausa por `IntersectionObserver` (`state.visible`); reduced motion = quadro fixo, sem redesenho; fallback SVG com as 7 curvas se não houver WebGL ou derivadas; perda/restauração de contexto tratadas; **sem RAF próprio** (o host chama `render(t)`, no app seria o `gsap.ticker`).

## 2. Comparação visual

`docs/evidence/wave-shader/`: `comparativo-1.png` (onda original, campo animado, lente em dois pontos), `comparativo-2.png` (estático, fallback SVG, campo em dois instantes), `comparativo-3-silk-vs-onda.png` (Silk com a paleta 4plain × este campo, fora e dentro da lente), mais as capturas individuais.

- [F] A onda original aparece como família de 7 curvas paralelas. O campo as dobra e cruza (a camada de trás cruza a da frente) sem sair da linguagem da curva.
- [F] Na lente, o campo se endireita para a onda original e a lente vira o único lugar com ordem: a ideia “a lente revela” fica geométrica, não decorativa.
- [F] Frente ao Silk recolorido, não há massa líquida nem mistura de cores: só linha ink/lime/olive.
- Movimento: velocidades de 5 a 11 px de design por segundo. [F] Entre dois instantes separados por 3,6 s a mudança é pequena. É “controlado”, talvez controlado demais; é só ajustar os fatores no shader.

## 3. Medições

Software GL (SwiftShader no headless shell, **não representa GPU**), 1440 × 900, 4 s:

| Cenário | FPS | quadro méd / p95 (ms) |
|---|---|---|
| Campo animado | 17 | 59 / 67 |
| Campo, CPU 4× | 23 | 44 / 67 |
| Lente com mouse | 23 | 44 / 67 |
| Lente com mouse, CPU 4× | 23 | 44 / 67 (0 tarefas longas) |
| Campo em 390 × 844 | 60 | 16,7 / 16,7 |
| Reduced motion | 60 | 0 redesenhos |

O throttling de CPU não piora porque o gargalo é o raster por software, não JavaScript. O custo escala com os pixels (390 × 844 roda a 60).

GPU real (navegador do app, AMD Radeon integrada, ANGLE/D3D11, painel visível, 145 Hz, 967 × 905):
- Campo animado: **143 FPS** (7,0 ms, limitado pelo vsync), p95 7,1 ms.
- Teste de carga com 128 desenhos do mesmo quadro por frame: 54 ms por quadro ⇒ **≈ 0,4 ms de GPU por desenho** (limite superior). Em 1440 × 900 com DPR 1,5 (≈ 3,3× os pixels) [H] ≈ 1,4 ms nessa iGPU.
- Comparação indicativa com o Silk: ≈ 0,6 ms por canvas, método diferente (canvases empilhados); o shader próprio parece mais barato, mas os métodos não são iguais.
- Aviso: o Chrome mantém no máximo 16 contextos WebGL vivos. Os testes de “24” e “96” canvases só desenhavam 16 por quadro. Isso também corrige a estimativa do Silk em `13-FRAMER-DOTS-VS-SILK.md` (já ajustada lá).

Comportamento (checagens automáticas, 8/8):
pausa fora da viewport (91 desenhos em 1,5 s visível, 0 fora, retoma ao voltar); perda e restauração de contexto (0 desenhos durante a perda, volta a desenhar); reduced motion sem redesenho; fallback estático (7 curvas SVG, 0 desenhos WebGL); `getContext` nulo cai no SVG; DPR 3 limitado a 1,5; sem erros nem avisos de console.

## 4. Avaliação e recomendação

Dá para ter uma linguagem de movimento própria a partir da onda? [R] **Sim, com ressalvas.**

A favor:
1. Toda a geometria vem da curva 17:3; ela é primitiva, deformação e relaxação. Não depende de ruído nem de paleta emprestada.
2. A interação com a lente tem um sentido (percepção organiza o campo), e é o que diferencia de “fundo de linhas”.
3. Barato e robusto: ≈ 0,4 ms de GPU a 967 × 905, pausa, fallback, reduced motion e contexto perdido resolvidos num módulo de ~250 linhas.

Contra:
1. [H] Linhas de contorno fluidas são um tropo conhecido. O que torna isto 4plain é a cúbica exata e o comportamento da lente, não o traço. Sem a lente, o campo sozinho corre o risco de parecer “wave lines” de template.
2. O Hero aprovado tem três elementos de hierarquia. Um campo animado sempre visível seria um quarto; [R] só com intensidade baixa atrás da palavra, ou só dentro da lente.
3. Integração não é trivial: a lente do app é DOM com `clip-path` e duas camadas. O protótipo desenha o interior da lente no próprio shader. No app seriam dois canvases (plano e revelado) com o mesmo relógio, ou um canvas sob as duas camadas. Isso mexe na regra “lente = DOM + clip-path” do `CLAUDE.md` e exige decisão.
4. Não foi testado em aparelhos reais, outras GPUs, Safari/Firefox, nem a 5 anos de máquinas modestas.

Próximo passo sugerido, só com sua aprovação: **Experimento 02**, integração em cópia do app (não no app aprovado): campo de baixa intensidade na camada plana e versão relaxada na camada revelada, comparando a hierarquia do Hero com e sem campo. Alternativa mais conservadora: usar o campo só em transições e fundos de seção, deixando o Hero como está.

## 5. Não verificado

Desempenho em GPUs discretas e em celulares; WebGL1 sem `OES_standard_derivatives` (cai no fallback, mas só testei a simulação por `getContext` nulo); comportamento com a lente real do app; legibilidade de texto sobre o campo; ajuste fino da velocidade e da intensidade.
