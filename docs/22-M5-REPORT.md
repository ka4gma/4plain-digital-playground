# M5: Process (relatório)

Data: 2026-11-23. Escopo: só M5. Sem deploy, sem dependências novas, Figma não tocado.
**Status: aprovado visualmente pelo usuário em 2026-11-23 (a aprovação respondeu à pergunta que incluía a confirmação das 7 fases do método da 4plain; premissa tratada como confirmada).**
Fonte visual: Figma desktop `217:176` / `217:256` / `217:335` / `217:411` (etapas 1 a 4) e `240:412` (mapa 4 etapas × 7 fases); mobile `221:390` / `221:467` / `221:543` / `221:616`. Não existe quadro mobile do mapa.

## O que foi feito

- **Dados** (`src/data/process.ts`): 4 etapas (nome, frase de abertura, "Você recebe", aprovação, subetapas) com os textos do Figma e as versões curtas do mobile; 7 subetapas no total; `stepFromProgress` (um quarto por etapa).
- **Cena presa** (`#processo`): seção de 5 viewports com cena sticky; 4 quadros sobrepostos que alternam por opacidade (320 ms) conforme `data-step` (1..4, escrito pelo `ProcessScrub` a partir do progresso do ScrollTrigger, carregado sob demanda). Cada quadro tem eyebrow "Etapa n de 4", título em contorno (Anton 112), frase, "Você recebe", aprovação com selo lime, subetapas e trilho de progresso (4 segmentos; rótulos no desktop).
- **Motivo de fidelidade** (`ProcessMotif`): a mesma página em 4 graus de acabamento: 1 pontos e achados com a lupa do diagnóstico, 2 contornos e amostras de cor, 3 blocos cheios, 4 acabamento (destaque lime e marcas nos cartões). Posições em % da caixa de 640 (320 no mobile). A foto do Figma (retrato pessoal) virou **silhueta neutra**; o logotipo usa o símbolo 4P real.
- **Lente = prévia do resultado** (300 px; 208 em toque): dentro dela o motivo já aparece no nível 4, em qualquer etapa.
- **Navegação**: `SiteNav` ganhou `current`: "Processo" fica lime com sublinhado e os demais em cinza, como no Figma.
- **Mapa** (`#processo-mapa`): "4 etapas, 7 fases", 4 colunas com topo lime, subetapas e aprovações. Sem lente (o quadro do Figma não tem). A nota "Premissa a confirmar…" do quadro **não entra na página** (aviso interno do desenho).
- **Mobile**: layouts 390 das 4 etapas (sem "Você recebe"; subetapas numa linha). O mapa mobile é uma coluna única (**layout proposto por mim**, textos do Figma).
- **Sem JS / reduced motion**: sem pin; os 4 quadros ficam empilhados e legíveis.

## Verificado

- `tsc`, `eslint`, 100 testes (11 novos: dados, `stepFromProgress`, marcação), build.
- `scripts/process-shots.mjs`: 25 checagens PASS (4 etapas fixas com só o quadro certo visível, título, link atual, lente com motivo no nível 4, pin real com ordem 1,1,2,2,3,3,4,4, mapa 4×7 sem a nota, mobile 390 sem rolagem horizontal, reduced motion, sem JS, console limpo).
- Regressão: Works (29) e Manifesto/Hero (17) continuam PASS.
- Capturas em `docs/evidence/m5-process/`.

## Pendências e limites

- **Premissa das 7 fases (decisão #2 do plano)**: assumi que "sete fases" é o método de 7 fases da 4plain (Descoberta, Direção criativa, Arquitetura, Implementação, Refinamento visual, QA, Entrega); o Método Eixo (infoproduto) tem 4 pilares próprios. **Preciso da sua confirmação** antes de publicar.
- Comparação com o Figma por captura lado a lado, não por pixel. Troca de etapa é um crossfade simples; sem animação do motivo entre os níveis além da troca de quadro.
- Leitores de tela leem os 4 quadros em ordem (os não ativos ficam em opacidade 0, não removidos).
- Não testados: Safari, Firefox, iOS, aparelho real, tablet, Lenis com barras do iOS.
- Menu: `#capacidades` e `#contato` ainda apontam para seções que não existem.
