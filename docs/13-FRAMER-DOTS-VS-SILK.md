# Análise comparativa: Framer Dots × SilkGradient

Data: 2026-11-18. Nada foi instalado, integrado, publicado nem alterado no PLAIN SIGHT (só este documento e as imagens em `docs/evidence/framer-compare/`). Código baixado como texto para uma pasta temporária fora do projeto e executado só numa página isolada (servidor local na porta 3200, já encerrado).
Legenda: **[F]** lido ou medido · **[H]** hipótese · **[R]** recomendação.

## 1. Acesso

Os dois links `framer.com/m/...` devolvem um stub de 3 linhas que reexporta de `framerusercontent.com/modules/.../Dots_1.js` e `.../SilkGradient.js`. [F] Os dois módulos reais foram lidos por inteiro (Dots 10,6 KB, Silk 10,4 KB, sem minificação pesada). Nenhuma limitação de acesso.

## 2. Código-fonte

| | Dots (`Grid`) | SilkGradient |
|---|---|---|
| Técnica [F] | DOM + SVG. Um `<div>` por ponto (ou `<svg>` por “+”), linhas SVG. Opacidade por distância ao cursor, `transition: opacity .2s` | WebGL 1, um triângulo cobrindo a tela, fragment shader: simplex noise com distorção de domínio (5 chamadas de `snoise` por pixel), faixas de cor por razão, grão/dither |
| Estado/loop [F] | React `useState` com a posição do mouse em **cada** `mousemove` na `window` (via `startTransition`); recalcula todos os pontos. RAF próprio só se `fadeDelay > 0` | RAF próprio (`requestAnimationFrame`), pausa por `IntersectionObserver`, DPR limitado a 1,5, `powerPreference: low-power`, quadro estático em `prefers-reduced-motion` |
| Dependências [F] | `react`, `react/jsx-runtime`, `framer` (só `addPropertyControls`, `ControlType`, `useIsStaticRenderer`) | `react`, `react/jsx-runtime`, `framer` (`addPropertyControls`, `ControlType`, `RenderTarget`) |
| Props [F] | gridType (dots-lines, lines, dots, plus, plus-lines), cores, dotSize, spacing 30–500, proximityRadius 50–300, maxOpacity, backgroundOpacity, fadeDelay, thickness, hoverDarken | até 8 cores com razão, direction, speed, scale, stretch, turbulence, softness, grain, seed, animateInCanvas |
| Cores padrão [F] | cinza `#9CA3AF`, fundo `#E8F5A8` | `#03050C #0A2BD6 #3772FF #AFC9FF #FFFFFF` (azul) |
| Interação [F] | só `mousemove` (sem toque, sem teclado); `pointer-events: none` | nenhuma |
| Licença [F] | **Não há licença nem cabeçalho de autoria nos arquivos.** A página de Asset Sharing do Framer não traz termos de reutilização. **Não verifiquei os Termos do Framer nem o autor.** | idem. O simplex noise do shader parece o de Ian McEwan/Ashima (MIT) [H], sem aviso preservado |

Next 16 / React 19 [F]: nenhum dos dois foi executado dentro do Next. Rodaram sem erro nem aviso de console em React 19.1.0 isolado, com um substituto mínimo de `framer`. Ambos são só cliente. Sem o pacote `framer` (proibido instalar), precisam ser portados: trocar os imports por constantes. O Silk atribui `propsRef.current = props` durante a renderização, o que a regra `react-hooks/refs` do projeto rejeita; teria de ser reescrito. [H] Em StrictMode o Silk recria o contexto GL no remonte; não tratei perda de contexto (não há `webglcontextlost` no código).

## 3. Desempenho

Medições minhas, página isolada 1440 × 900, 4 s de mouse em movimento.

| | Software GL (headless), CPU 1× | CPU 4× | Observação |
|---|---|---|---|
| Silk (padrão e paleta 4plain) | 14 a 16 FPS | 15 FPS | Raster por software (SwiftShader): **não representa GPU**, só mostra que o shader é pesado em CPU |
| Dots 414 nós | 60 FPS | 55 FPS (p95 33 ms) | tick de React por `mousemove` |
| Dots plus+lines, 48 px (1204 nós) | 58 FPS | **27 FPS, 11 tarefas longas** | cresce com o número de pontos; heap +7 MB em 4 s |

GPU real (navegador do app, AMD Radeon integrada via ANGLE/D3D11, painel visível, 145 Hz):
- Silk 967 × 905: **143 FPS** (7,0 ms, limitado pelo vsync).
- Para achar o custo: 6 canvases empilhados mantêm 144 FPS; **24 canvases caem para 62 FPS** (16,1 ms). **Correção feita no Experimento 01:** o Chrome mantém no máximo 16 contextos WebGL vivos, então esse teste exercitou ≤ 16 canvases, não 24. [H] ≈ 0,6 ms de GPU por canvas desse tamanho ((16,1 − 7) / 15); em 1440 × 900 com DPR 1,5 seria ≈ 3× isso nessa iGPU. Estimativa por interpolação, não medição direta de GPU.
- Dots só foi medido na CPU; seu custo de GPU é composição de camadas, sem shader.

## 4. Comparação visual (execução isolada)

`docs/evidence/framer-compare/comparativo-1-isolados.png` (padrão e paleta 4plain), `comparativo-2-aplicacoes.png` (interior da lente e fundo de Hero), `movimento-silk-brand.png` (3 instantes do Silk).

- **Dots** [F]: grade fina de pontos/“+” e linhas com acendimento por proximidade do cursor. Sutil, quase técnico; sem profundidade nem movimento próprio; personalização limitada a cor, passo e raio.
- **Silk** [F]: massas de cor fluidas com dobras e grão, movimento contínuo lento. Tem profundidade e muito controle, mas **mesmo recolorido com ink, olive e lime lê-se como gradiente líquido genérico** (a paleta 4plain não muda a linguagem).

## 5. Aplicações

| Uso | Dots | Silk |
|---|---|---|
| Hero | Redundante: o Hero já tem a grade de 6 colunas; pontos viram o “fundo pontilhado” comum | Compete com a palavra em contorno e com o espaço negativo; a hierarquia aprovada (palavra, lente, frase) se perde |
| Interior da lente | Coerente como instrumento (régua, marcas), mas repete a grade e as sete curvas já aprovadas | Dá profundidade e movimento dentro da lente, mas o resultado é “líquido”; briga com a onda autoral |
| Fundo de seção | Funciona, porém é recurso visto em milhares de sites | Funciona em baixa opacidade, porém é o efeito mais comum de landing page |
| Transição entre cenas | Não serve | O motor (tela cheia + ramp + grão) serviria; a transição prevista no projeto é a **onda original**, não ruído |
| Works | Não serve | Fundos por projeto gerariam sensação de repetição; Works pede composições próprias |

## 6. Recomendação

[R] **Não usar nenhum dos dois como está.** Nenhum passa no critério “parece feito só para a 4plain”.

Se for preciso escolher um: **SilkGradient tem mais potencial, só como base técnica**, não como aparência. O que aproveitar do código: passe único em tela cheia, rampa de cores por faixas, grão contra banding, pausa por IntersectionObserver, DPR limitado, quadro estático em reduced motion. O que trocar: o campo de simplex noise por um **campo derivado das sete curvas da onda do Figma 17:3** (isolinhas/distância à cúbica, com distorção controlada), para o efeito ser a onda da marca em movimento e não um gradiente. Ligado ao `gsap.ticker` (um RAF só) e aplicado, se aprovado, ao interior da lente ou a uma transição. Seria código novo da 4plain, escrito do zero, o que também resolve a licença não verificada.

**Dots: descartar.** A ideia útil (revelar estrutura por proximidade) a lente já faz com mais precisão e identidade; o componente repete a grade existente, é o padrão visual mais genérico dos dois e custa CPU (um re-render do React por `mousemove`).

Riscos de seguir a recomendação: WebGL dentro da camada revelada muda a decisão “lente = DOM + clip-path” do `CLAUDE.md` (hoje WebGL é só plano B); o canvas continua sendo desenhado inteiro mesmo recortado pela lente; custo de GPU em máquinas modestas não foi medido além da iGPU acima.

## 7. Não verificado

Termos do Framer e autoria dos módulos; execução dentro do Next 16; Safari/Firefox; GPUs fora da AMD integrada; comportamento do Silk em perda de contexto WebGL; transição entre cenas e Works foram avaliadas só por análise, sem demonstração.
