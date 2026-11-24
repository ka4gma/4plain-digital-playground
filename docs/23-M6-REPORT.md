# M6: Capabilities (relatório)

Data: 2026-11-23. Escopo: só M6. Sem deploy, sem dependências novas, Figma não tocado.
**Status: aprovado visualmente pelo usuário em 2026-11-23.**
Fonte visual: Figma desktop `213:171` (em queda), `213:198` (assentado), componente `PS/Chip` `213:119` (Plain, Solid, Accent); mobile `219:286` (arraste com o dedo). A transição "onda inverte a página" (`228:1131`) e a Connection ficam para o M7.

## Spike: física

Decisão do plano (item 7): DOM com molas ou biblioteca leve. **Escolhido: DOM + motor próprio** (`physics.ts`, ~190 linhas).
- Motivo: o `docs/04` não lista biblioteca de física, o caso é empilhar 8 retângulos, e o motor próprio é determinístico (passo fixo de 1/120 s), roda também no servidor (layout assentado do mobile no SSR) e não pesa no bundle.
- Modelo: retângulos alinhados aos eixos (centro, largura, altura), gravidade, chão, paredes, restituição 0,12, atrito, "sono" (peça quase parada e apoiada dorme; acorda quando algo cai nela ou ao arrastar). A rotação é só visual: gira enquanto cai e volta ao ângulo de repouso ao se apoiar.
- O spike achou um defeito (peças empurradas para baixo do chão por peças em cima): corrigido com "peça de baixo no chão não se move" + garantia final de chão. Coberto por testes (10 de física).

## O que foi feito

- **Dados** (`src/data/capabilities.ts`): 8 peças com tamanhos, posição "em queda" (centro e rotação) e "assentado" (desktop) do Figma; mundo físico de cada quadro (chão 806 / 772, paredes nas margens).
- **Cena** (`#capacidades`): título em contorno (Anton 158), frase, linha de chão, 8 peças Anton 56. HTML já nasce **assentado** (sem JS, reduced motion, SEO). Com JS as peças voltam ao quadro "em queda" e caem quando a cena entra na tela (IntersectionObserver, 35 %).
- **"Ganhar peso"**: plano (contorno cinza) → sólido (branco; Identidade visual e Motion design em lime) quando a peça se apoia. A troca é só opacidade entre duas camadas.
- **Arrastar e soltar** (mouse e toque): a peça presa fica lime (como no Figma mobile), segue o ponteiro e, ao soltar, herda a velocidade; as peças que estavam sobre ela voltam a cair.
- **Mobile** (390): título 58, peças Anton 28, dica "Arraste as peças. Elas caem e se apoiam." O Figma só tem o quadro de arraste; o repouso mobile (torre de peças) vem da simulação.
- Um RAF só (gsap.ticker), a simulação para quando tudo repousa. Reduced motion e sem JS: peças assentadas e estáticas. `?cp=fall` congela o quadro "em queda" (QA).

## Verificado

- `tsc`, `eslint`, 115 testes (15 novos: física e dados, marcação), build.
- `scripts/capabilities-shots.mjs`: 16 checagens PASS (em queda, queda real, assentado sem peça abaixo do chão ou fora das margens, 2 peças lime, arrastar e soltar, mobile, reduced motion, sem JS, console limpo).
- Regressão: Process (25), Works (29), Manifesto/Hero (17) PASS.
- Capturas em `docs/evidence/m6-capabilities/`.

## Limites

- O empilhamento da física não reproduz exatamente o desenho "assentado" do Figma (3 fileiras parecidas, mas outra ordem); o estado sem JS/reduced motion usa as posições exatas do Figma.
- Colisão por retângulo sem rotação: as peças giram ±1,5° e podem se sobrepor alguns px nas pontas (como no desenho).
- Sem lente nesta cena (o Figma não tem). Teclado: as peças não são arrastáveis por teclado (decorativo); o conteúdo é uma lista legível.
- Mobile: em 350 px de largura as peças formam uma torre; não há quadro de referência do repouso mobile.
- Não testados: Safari, Firefox, iOS, aparelho real (arrasto por toque), tablet, CPU lenta. Custo por quadro não medido.
- Menu: `#contato` ainda aponta para seção que não existe (M7).
