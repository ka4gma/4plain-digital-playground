# Experimento 02: campo de ondas orgânico (nova direção visual)

Data: 2026-11-18. Cópia experimental em `docs/spikes/wave-shader/` (`wave-field2.js`, `v2.html`). **Nada do app aprovado foi tocado**; sem Figma, sem integração, sem M2. Servidor de teste encerrado.
Legenda: **[F]** observado/medido · **[H]** hipótese · **[R]** recomendação.

## 1. Diagnóstico da versão anterior

[F] Era um problema de escala e de amplitude, não de bug. Em 1440 px de largura a cúbica 17:3 tem um único período; a janela da lente cobre ~12 % dele, então tudo ali é um trecho quase reto. Os harmônicos eram só alguns pixels, e dentro da lente a deformação era zerada, justamente onde a onda original deveria ficar legível.

## 2. O que mudou no sistema

- **A cúbica passa a ser a estrutura, não a imagem.** Campo de altura `h(x, y, t)` = cúbica original + 3 harmônicos da própria cúbica (frequências 0,55 a 2,7 ciclos por 1440; um contra-propagante), com **envelope de amplitude** e **modulação de frequência** também lidos da cúbica. As linhas são isolinhas de `h`: se comprimem e se abrem sem se cruzar.
- **Propagação e defasagem:** cada harmônico viaja a 30 a 90 px/s e tem acoplamento em y (frente de onda inclinada), então as linhas de cima e de baixo estão em fases diferentes.
- **Interferência e profundidade:** segunda camada (lime-800) com outros harmônicos; onde cruza a da frente aparece a interferência. Linhas de baixo são mais fortes (mais “perto”).
- **Espessura e intensidade** crescem onde as linhas se comprimem (derivada em tela).
- **Cursor:** ondas radiais saem do ponto do cursor (perfil da cúbica) e o campo é arrastado na direção do movimento (velocidade suavizada).
- **Lente:** fora, o campo completo; dentro, os harmônicos caem a ~20 % e a janela é comprimida em x e y (3,2×), então a **cúbica original aparece inteira, curva, com mais linhas**. Raio de transição de 1,35 R; a borda tem 14 px de feather (sem corte) e um anel fraco.
- Mantidos: um canvas, DPR ≤ 1,5, pausa por IntersectionObserver, reduced motion = quadro fixo, perda de contexto, fallback SVG de 7 curvas. Em telas < 700 px a janela de design é 820 (a onda continua legível) e o campo é centralizado em y.

## 3. As três variações

Capturas em `docs/evidence/wave-shader-v2/`: `static-t2/t5/t8/t11.png` (A, B, C lado a lado em 4 instantes), `movimento-tira-A-B-C.png` (5 instantes a 0,4 s, 3 linhas), **vídeos** `comparativo-movimento-A-B-C.mp4` (7 s, 20 fps) e `D-escolhida-1280x800.mp4`. Mesmo trajeto de cursor nas três.

| | A · amplas e fluidas | B · densas, interferência | C · assimétricas |
|---|---|---|---|
| Linhas | 7, passo 84 | 10, passo 58 | 7, passo 92 irregular |
| Velocidades | 40 a 75 px/s | 48 a 92 px/s | 42 a 80 px/s |
| Camada de fundo | média | forte + estratos | média + estratos leves |
| Leitura [F] | calma, limpa, o fluxo se lê de imediato; lente muito clara | máxima sensação de campo e profundidade; **mais cheia**, o interior da lente fica lotado (10 linhas) e os estratos criam um moiré fraco nas bordas | mais personalidade (espaçamento desigual, linhas grossas); **mais pesada e “enlameada”** (lime-800 grosso) |

Comparação, não pelo mais complexo:
- **Personalidade:** C > B > A. **Legibilidade:** A > C > B. **Sofisticação:** A ≈ C > B (B começa a lembrar fundo de template).
- [R] **Direção D = A com um pouco de C** (assimetria 0,3, compressão um pouco maior, ondas do cursor 24 px). Mantém a clareza e a lente legível, ganha irregularidade autoral sem o peso de C. Sem os estratos de B.

## 4. Desempenho (depois de escolher D)

GPU real: headless shell com ANGLE/D3D11 na AMD Radeon integrada, **sincronizando com `readPixels` a cada quadro** (tempo de submissão + execução, limite superior por incluir a leitura). Mediana de 80 quadros:

| Tela (canvas DPR ≤ 1,5) | A | B | C | **D** |
|---|---|---|---|---|
| 967 × 905, DPR 1 | 1,35 ms | 1,42 | 1,49 | **1,39** |
| 1440 × 900, DPR 1 | 1,75 | 1,88 | 1,84 | **1,76** |
| 1440 × 900, DPR 1,5 | 3,12 | 3,17 | 3,23 | **3,09** |
| 390 × 844, DPR 2 (cai a 1,5) | 1,25 | 1,27 | 1,30 | **1,22** |

- O custo é o mesmo nas três direções (domina a leitura da tabela); a escolha é só visual. D a 1440 × 900 e DPR 1,5 usa ≈ 3 ms (≈ 19 % de um quadro de 60 Hz) nessa iGPU, em cima do resto da página.
- Software GL (SwiftShader, só comparativo): D a 1440 × 900 roda ≈ 5 FPS (≈ 3× mais pesado que o Experimento 01); com CPU 4× e com mouse não muda (gargalo é raster por software). 390 × 844: 11 FPS.
- Navegador do app (GPU real, 145 Hz, 967 × 905): D a **141 FPS** (7,1 ms, vsync) numa rodada limpa. Tentativas de teste de carga no painel foram interrompidas pelo painel ser pausado pelo app (RAF a 1 Hz), por isso o custo acima vem do método com `readPixels`.
- **Correção:** o “≈ 0,4 ms por desenho” do Experimento 01 vinha de contagem de quadros sem sincronizar a GPU e subestima. Os números deste documento são os confiáveis; o shader novo tem ~20 % mais leituras de textura que o antigo mas o custo real do antigo não foi remedido com este método.

Verificações automáticas (8/8): pausa fora da viewport (81 desenhos em 1,5 s visível, 0 fora), perda e restauração de contexto, reduced motion (quadro desenhado uma vez, 0 redesenhos), fallback SVG de 7 curvas, `getContext` nulo cai no SVG, DPR 3 → 1,5, sem erros de console.

## 5. Critério de aprovação e o que falta

[F] Nos quadros e nas tiras o campo se lê como fluido e em movimento: curvaturas fortes, linhas que se comprimem e se afastam, interferência entre camadas, campo arrastado atrás da lente. Dentro da lente a cúbica original aparece inteira e curva.
[H] **Eu não consigo assistir ao vídeo.** A percepção de movimento “imediata” foi inferida de quadros a 0,4 s e das velocidades; **a aprovação depende de você assistir `D-escolhida-1280x800.mp4` e `comparativo-movimento-A-B-C.mp4`** (ou abrir `v2.html` e mexer o mouse).

Riscos: com a lente do app (DOM), o interior continua sendo o campo relaxado desenhado por outro canvas; o protótipo desenha lente e campo no mesmo shader. A hierarquia do Hero (palavra, lente, frase) pode sofrer com um campo sempre visível; testar com intensidade menor. Nenhum teste em GPU discreta, celular real, Safari ou Firefox.
