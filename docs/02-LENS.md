# Lente: estratégia técnica

Prioridade técnica nº 1. Decisão proposta, com evidência medida nesta máquina. Marcação: **[F]** medido ou lido · **[H]** hipótese · **[R]** recomendação.

## 1. Requisitos (do briefing aprovado)

Máscara visual real · revelar conteúdo e imagens coloridas · movimento com interpolação e mola · mouse e toque · fallback sem JavaScript · reduced motion · desempenho em máquinas modestas · manutenção simples.

## 2. Alternativas comparadas

| Técnica | Fidelidade | Responsividade e conteúdo | Manutenção | Desempenho medido (ver §3) |
|---|---|---|---|---|
| **A. `clip-path: circle()` numa cópia DOM** | Total (mesma fonte, mesmo layout, imagens reais) | Grátis: é o mesmo componente renderizado em modo “revelado” | Alta: uma árvore, duas camadas | Bom até Ø 800 (≈ 14 ms); sobe com a área (Ø 1800 ≈ 17 ms); 4 lentes ≈ 22 ms |
| **B. `mask-image: radial-gradient`** | Total, aceita borda suave | Igual a A | Alta | Pior: ≈ 15 ms mesmo com raio pequeno. Sem ganho: o desenho usa borda dura |
| **C. SVG `clipPath`** | Total | Igual a A | Média (nós SVG extras) | Igual ao clip-path (14 a 20 ms). Sem ganho |
| **D. Frame circular com `overflow:hidden` movido por `transform` + camada interna contrarregistrada** | Total | Boa | Média | **Melhor com raio fixo** (≈ 7 ms, só compositor). **Pior com raio animado** (27 ms) |
| **E. Canvas 2D desenhando um bitmap pré-rasterizado** | Perde DOM, fonte e layout automáticos: o bitmap precisa ser gerado | Ruim: cada breakpoint precisa de bitmap; texto vira pixel | Baixa | **Melhor em tudo** (≈ 7 ms constante, também a 2× DPR e com raio animado) |
| **F. WebGL (shader + textura)** | Como E, com efeitos extras | Como E | Baixa | Não medido. Mesmo problema de E (precisa de textura) e mais código |

## 3. Medição (spike descartável, fora do projeto)

[F] Página HTML estática com 60 blocos, 20 parágrafos, uma foto e uma palavra gigante, camada revelada idêntica à plana, lente em trajetória Lissajous por 2,5 s por caso. Navegador: painel embutido do Claude Desktop (Chromium com GPU). Tela com ~140 Hz (quadro mínimo ≈ 7,1 ms). Viewport 967×905, DPR 1, palco 1280×800. **Uma rodada por caso**; valores indicativos, não absolutos.

| Caso | Quadro médio (ms) | p95 (ms) | Quadros > 20 ms |
|---|---|---|---|
| clip-path · Ø 320 | 7,9 | 11,7 | 3 de 317 |
| clip-path · Ø 800 | 13,7 | 17,2 | 7 de 183 |
| clip-path · Ø 1800 | 16,6 | 22,3 | 16 de 151 |
| clip-path · 4 lentes Ø 640 | 21,8 | 29,2 | 86 de 115 |
| clip-path com `will-change` · Ø 1800 | 17,4 | 23,3 | 21 de 143 |
| mask-image · Ø 320 / 800 / 1800 | 15,3 / 15,3 / 15,2 | 19,3 / 18,4 / 19,2 | 5 / 1 / 6 |
| SVG clipPath · Ø 320 / 800 / 1800 | 7,8 / 13,1 / 16,3 | 10,9 / 18,2 / 22,1 | 5 / 4 / 12 |
| transform + clip fixo · Ø 320 / 800 / 1800 / 4×640 | 7,1 / 7,0 / 7,1 / 7,3 | 7,1 / 7,1 / 7,1 / 7,2 | 2 / 1 / 2 / 3 |
| canvas 2D · Ø 320 / 800 / 1800 / 4×640 | 7,4 / 7,0 / 7,1 / 7,1 | 7,1 / 7,1 / 7,2 / 7,1 | 1 / 0 / 0 / 2 |
| **Raio oscilante 160 a 900** · clip-path | 13,8 | 19,0 | 9 de 181 |
| **Raio oscilante** · transform+clip com width/height | **26,9** | 42,3 | 65 de 93 |
| **Raio oscilante** · híbrido transform + clip-path no frame | **34 a 43** | 60+ | maioria |
| **Raio oscilante** · canvas 2D a 1× e 2× DPR | 7,1 | 7,1 / 7,6 | 1 / 0 |

Leitura:
- Em tela de 60 Hz (orçamento 16,7 ms), clip-path fecha o orçamento até Ø 800. Acima disso e com várias lentes, estoura.
- `will-change: clip-path` não ajudou. `mask-image` não ajudou.
- Mover um frame fixo por `transform` é praticamente de graça, mas **redimensionar** esse frame é caro. Híbridos não resolveram.
- Canvas é imbatível, **se** o bitmap existir.

Limites da medição [F]: uma máquina, uma tela de ~140 Hz, uma rodada, GPU não identificada, sem Safari, sem Firefox, sem Android. Repetir na Etapa M1 com throttle de CPU 4× e em celular real.

## 4. Decisão

**Motor da lente: DOM com `clip-path` aplicado diretamente por JavaScript (`element.style.clipPath`), num único RAF, com governador de qualidade.** Canvas fica como plano B documentado, não como padrão.

Por quê:
1. **Fidelidade e manutenção.** A camada revelada é o mesmo componente em outro modo. Tipografia, layout, imagens e responsividade vêm de graça e não divergem.
2. **O custo medido cabe no orçamento do desenho.** A lente de repouso é Ø 320 (≈ 8 ms) e a de hover Ø 400. Só o “abrir” chega a Ø 1800, uma vez, em 700 ms.
3. **Uma lente por quadro.** O desenho já prevê isso. Várias lentes simultâneas estouram o orçamento (22 ms).
4. **Há saída se o orçamento falhar** (governador e plano B abaixo).

Por que não canvas como padrão: exige gerar bitmaps por breakpoint (ou reescrever o layout em canvas), perde texto real e quebra a regra “a camada revelada é cópia do DOM”. O desenho de Alternativa A (formas, pontos, linhas) seria barato de reescrever em canvas, mas Works e Manifesto têm texto e imagens que não seriam.

## 5. Especificação

### 5.1 Estrutura DOM (por cena revelável)

```tsx
<RevealScope scene="hero">          {/* server component; position: relative; isolation: isolate */}
  <div data-lens-layer="plain">…conteúdo real…</div>
  <div data-lens-layer="revealed" aria-hidden="true" inert>…mesmo conteúdo, modo revelado…</div>
</RevealScope>
```

- `RevealScope` recebe `render(mode: 'plain' | 'revealed')` e chama duas vezes. IDs, âncoras, formulários e foco **só existem na camada plana**; a revelada usa variantes não interativas.
- A camada revelada fica fora da árvore de acessibilidade (`aria-hidden`) e fora do foco (`inert`).
- Modos de variável do Figma viram escopos de tokens: `[data-lens-layer="revealed"] { --ps-surface: #cbd32f; … }` (valores do arquivo, coleção `Playground — Lens`). Tokens estáticos de modo ficam em custom properties; **a posição da lente nunca vai em custom property** (invalidaria o estilo da subárvore a cada quadro).

### 5.2 Fallback sem JavaScript

```css
[data-lens-layer="revealed"] { display: none; }
html.lens-on [data-lens-layer="revealed"] { display: block; clip-path: circle(0 at 50% 50%); }
```
`lens-on` só é adicionada depois da hidratação e quando há suporte e movimento permitido. Sem JS, ou antes dele, a página é o estado plano completo e legível. Sem `clip-path` suportado (`@supports not`), idem.

### 5.3 Motor (`features/lens/engine`)

Estado por lente: `pos (x, y)`, `radius`, `vel`, alvo e modo. Integrador de mola semi-implícito por quadro (`dt` em segundos, limitado a 1/30):

```
a = k * (alvo − pos) − c * vel      // posição: k 180, c 24, massa 1
vel += a * dt;  pos += vel * dt
squash = min(|vel| / vmax, 0.06)    // opcional, desligável pelo governador
raio → mola para 320 | 400 | open
```

- **Um RAF só**: o callback entra no `gsap.ticker` (o mesmo do Lenis e do ScrollTrigger). Quando a mola repousa (|vel| e |erro| abaixo do limiar) o callback sai do ticker; um `pointermove` o recoloca. CPU ociosa ≈ 0.
- **Escrita no DOM**: uma string `circle(${r}px at ${x}px ${y}px)` por quadro, só se mudou mais de 0,1 px.
- **Coordenadas**: o ponteiro é lido em coordenadas de viewport e convertido para o contêiner com um retângulo em cache (`ResizeObserver`) corrigido pelo deslocamento de rolagem do Lenis. Sem `getBoundingClientRect` por quadro.
- **Ponteiro**: um único listener `pointermove` passivo no `document`, que só guarda o último ponto.
- **Ímã** em links/CTAs (`data-cursor="link"`): se a distância < 120 px, o alvo vira o retângulo do elemento (mola 300/28).
- **Estados**: repouso (Ø 320), alvo (Ø 400 sobre `data-lens-target`), magnético, aberta, varredura (3 s sem entrada: Lissajous lento), toque e reduzido.

### 5.4 “Abrir” sem custo sustentado

Ao passar de Ø 900 no press, a camada revelada **troca o recorte por opacidade** (fade da camada inteira por cima da plana, recorte removido). Isso evita manter `clip-path` em área grande por mais que alguns quadros e elimina o pior caso medido.

### 5.5 Toque (390 a 1023 ou `pointer: coarse`)

- Pointer Events, `touch-action: pan-y` nas áreas reveláveis: rolagem vertical continua do navegador; arrasto horizontal move a lupa.
- A lupa (Ø 208) aparece 80 ms após `pointerdown`, fica **144 px acima** do dedo (haste de 2 px) e segue com a mesma mola. `pointercancel` (rolagem) a desfaz.
- Segurar ≥ 450 ms abre (Ø 1100). Soltar fecha em 500 ms.
- Sem dedo: varredura automática ≈ 9 s por ciclo, pausada fora da viewport.
- `navigator.vibrate(8)` no Android ao abrir (opcional, nunca no iOS). Giroscópio: fora do escopo.
- Dispositivo híbrido: o tipo vem de `event.pointerType` por evento, não do dispositivo.

### 5.6 Reduced motion

`prefers-reduced-motion: reduce`: sem mola, squash ou varredura. A lente aparece no ponto do último `pointerdown/click` ou fica desligada; troca de raio instantânea. A página continua inteira legível no estado plano.

### 5.7 Governador de qualidade

Média móvel do tempo de quadro (60 quadros). Se p95 > 22 ms: (1) desliga squash, (2) limita o raio a 520, (3) troca a mola por *snap* entre âncoras, (4) desliga a lente. Volta um degrau após 5 s abaixo de 14 ms. Escrito como máquina de estados pura, testável com sequências de `dt` sintéticas.

### 5.8 Ampliação e profundidade (Hero A v2)

A camada revelada pode ser ampliada em 5% em torno do centro da lente (`transform: scale(1.05)` com `transform-origin` no centro; o raio do `clip-path` é dividido por 1,05, porque o recorte também escala). É a paralaxe de profundidade do desenho. **Custo não medido**: medir em M1 junto com o spike; faz parte dos degraus do governador (§5.7, desligar primeiro). A distorção tipográfica da palavra na camada revelada é **estática** (transform por letra calculado no build), sem custo por quadro.

## 6. Plano B (se a medição em M1 reprovar)

Hero apenas: cena desenhada em Canvas 2D a partir de uma descrição tipada (retângulos, círculos, pontos, linhas, texto com a fonte carregada), com bitmap pré-rasterizado por breakpoint. A Alternativa A (forma e textura) se presta a isso. Mantém a camada plana em DOM. Custo: duplicar a descrição da arte e perder paridade automática com o layout.

## 7. Riscos específicos

| Risco | Mitigação |
|---|---|
| WebKit/Safari com `clip-path` em área grande mais lento (não medido) | Medir em M1; o fade de “abrir” já limita; governador |
| Cópia DOM dobra o custo de pintura da cena | Camada revelada só existe nas cenas reveláveis; `contain: paint` |
| Duplicação de IDs/foco | Regras do §5.1 e teste de integração |
| Divergência plano × revelado ao editar um só lado | `RevealScope` renderiza ambos a partir da mesma função; teste que compara a árvore de texto |
| Imagens grandes duas vezes | A camada revelada reutiliza a mesma URL (cache); lazy-decode |
| Telas de 60 Hz | Orçamento de 16,7 ms; medir em M1 com o monitor da própria máquina a 60 Hz |
