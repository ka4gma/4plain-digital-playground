# Hero A v2: direção autoral

Decisão do usuário (2026-11-18): **Alternativa A**, com a exigência de nenhum elemento genérico. A versão A v1 (halftone, quadrados empilhados, círculos, anéis, barras, linhas) foi **descartada por inteiro**. Esta é a versão nova.

Figma `aUAXsTdOmQ82XpDjuRX77t`, página Digital Playground, seção **J** (`245:383`).

| Quadro | Nó |
|---|---|
| Desktop plano | `245:384` |
| Desktop lente ativa | `245:409` |
| Leitura da composição (anotada) | `247:473` |
| Revisão crítica | `247:580` |
| Mobile plano / lupa | `247:383` / `247:402` |

Os quadros de A v1 e de B continuam na seção I, renomeados “descartada” e “não escolhida”.

## 1. Revisão crítica (resumo)

Regra: todo elemento precisa de função conceitual, visual ou interativa e de origem na linguagem da 4plain. Teste: “se eu remover, o que se perde?”.

- **Eliminados (7):** halftone, quatro quadrados empilhados, círculo com núcleo, anéis concêntricos, quarto de círculo, barras verticais, linhas horizontais. Nenhum tinha origem na marca; só preenchiam espaço ou imitavam “interface futurista”.
- **Mantidos do hero aprovado:** navegação, tese, assinatura do estúdio, palavra 4PLAIN em contorno, lente lime, grade, dica, “role”.
- **Novos (5), todos derivados da marca:** descritos abaixo.

## 2. Sistema

Fonte única de forma: o símbolo **4P** (medido do PNG da marca: traço ≈ 105 px em 818×531, raio 50, janela 267×165, haste que desce abaixo da base) e a **onda do Figma** (nó `26:69` de 17:3: cúbica `(0,20.78) (360,92.78) (1080,−51.21) (1440,20.78)`).

| # | Elemento | Plano | Lente | Função |
|---|---|---|---|---|
| 1 | **Símbolo 4P como estrutura** (vetor, escala 0,6, canto superior direito, alinhado à margem direita) | contorno cinza 1,5 px, com preenchimento de fundo: fica **na frente** da palavra e a haste a perfura | contorno ink 3 px sobre lime | Conceitual: a marca é a estrutura. Visual: ancora o canto e cria camadas |
| 2 | **Janela do P com pauta de onda** (a contraforma do P) | vazia | fundo ink com 7 curvas lime no formato da onda da marca | Conceitual: contraforma = abertura de leitura. Textura exclusiva do PLAIN SIGHT, só existe aqui |
| 3 | **Palavra sobre a onda** (distorção tipográfica) | linha de base reta (a aprovada) | cada letra desloca até 30 px e gira até 3° seguindo a mesma onda | Interativa/conceitual: o nome “em movimento” só onde há atenção |
| 4 | **Ampliação 1,05** da camada revelada em torno do centro da lente | — | paralaxe real | Interativa: profundidade física |
| 5 | **Lime = percebido** | só na frase-chave da tese | lente, ponto, linhas da pauta | Destaque com sentido; nada decorativo |

Sem outros elementos. O espaço negativo faz parte da hierarquia: tese, nome, símbolo.

## 3. Implementação (especificação)

- **`HeroSymbol`** (server): `<svg viewBox="0 0 818 531">` com o `d` do Figma em `fill-rule="evenodd"`. Estilo por modo via tokens (`--ps-*`). `pointer-events: none`, `aria-hidden`, posicionado acima da palavra no empilhamento. Medidas em `em`/`%` do contêiner.
- **`WavePauta`** (server): `<svg>` com 7 `<path>` cúbicos (`M 0 y C w·0.25 y+0.55h  w·0.75 y−0.55h  w y`), recortado pela janela. Gerado por função pura `lib/wave.ts` (testável).
- **`WaveRideWord`** (server): letras em `<span>` na camada revelada, com `--dy` e `--rot` **calculados no build** a partir da cúbica (`lib/wave.ts`, amplitude 0,06 em da fonte, rotação 0,9 × inclinação). Transform estático: **sem animação por quadro e sem JS**. A camada plana mantém a palavra única e reta.
- **Ampliação**: `transform: scale(1.05)` com `transform-origin` no centro da lente; o raio do `clip-path` é dividido por 1,05 (o recorte também escala). Duas escritas por quadro no mesmo elemento. **Não medido**: medir em M1; o governador desliga.
- **Lime na tese**: `<strong>` com cor `--ps-accent-perceived` só no plano.
- **Mobile**: símbolo à largura útil (350), lupa Ø 208 a 144 px do dedo, mesma pauta. Há muito espaço negativo entre símbolo e tese, por desenho.
- **Transições**: a onda real (cúbica acima) é a base das transições. Os storyboards da seção G usaram uma aproximação; **proponho redesenhá-los com a cúbica exata, mediante sua autorização** (não alterei a seção G).

## 4. Conferência do vetor

Comparação PNG × vetor reconstruído no quadro `247:473`: coincidem visualmente. Antes de M1, sobrepor a 400% e medir o erro; o logotipo oficial em SVG (se existir) substitui a reconstrução.

## 5. O que ainda precisa de sua aprovação

1. A composição A v2 (desktop e mobile).
2. Ampliação 1,05 como parte da lente.
3. Redesenho dos storyboards da seção G com a onda exata.
4. Troca da foto pessoal que ainda aparece nos quadros v1 do Hero e no objeto de Process (pendente desde a Fase 03).
