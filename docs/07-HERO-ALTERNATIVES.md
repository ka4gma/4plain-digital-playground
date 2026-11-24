# Hero: duas alternativas (sem fotografia pessoal)

> **Decisão (2026-11-18): Alternativa A.** A composição A v1 abaixo foi descartada por ser decorativa. Versão vigente em [08-HERO-A-V2.md](08-HERO-A-V2.md).

Arquivo Figma `aUAXsTdOmQ82XpDjuRX77t`, página Digital Playground, **seção I** (`235:383`). Quadros novos; nenhum quadro anterior foi alterado.

## O que mudou e o que ficou

Mantido: composição, navegação superior, palavra 4PLAIN em contorno, lente lime (Ø 480 na captura), grade, tese, dica, rolagem, hierarquia e posições.
Removido: o retrato e a assinatura pessoal (“Kauã Ribeiro · direção de arte e desenvolvimento”). Entrou: “4PLAIN Studio · estúdio criativo e tecnológico” (nomenclatura do rodapé do Figma e do próprio pedido).

## Quadros

| Quadro | Nó |
|---|---|
| A · plano / lente · desktop | `235:384` / `235:882` |
| B · plano / lente · desktop | `235:1886` / `235:1970` |
| A · mobile plano / lupa | `235:2146` / `235:2591` |
| B · mobile plano / lupa | `235:3491` / `235:3569` |
| Comparação e recomendação | `238:383` |

## A · Experimental Lens

Abstração de profundidade, textura e forma. Fora da lente: contornos cinza, halftone cinza e linhas. Dentro: planos empilhados em lime, ink, branco e olive, círculo com núcleo (eco da lente), quarto de círculo, barras e textura de linhas em tinta sólida sobre lime. Só a paleta da 4plain. Zero imagem raster.

## B · Visual Universe

Marca 4P no centro, três órbitas, estrelas esparsas, um “P” gigante recortado e quatro recortes circulares das obras (Método Eixo, Personal Trainer, Bicho de Casa, Bio 4plain) com rótulo. Fora da lente: tudo em cinza. Dentro: a cor real dos projetos, e a palavra-cena fica a 20% para os recortes aparecerem.

## Comparação e recomendação técnica

| Critério | A | B |
|---|---|---|
| Conceito | Profundidade e forma: PLAIN SIGHT em estado puro | Ecossistema das obras em órbita da marca |
| Paleta | Só a da 4plain | Entra a cor dos projetos (verde, vermelho, creme) |
| Peso | Nenhuma imagem extra; CSS/SVG | 4 imagens extras (a medir) |
| Mobile | Escala bem | Rótulos e planetas apertados |
| Acessibilidade | Decorativo | Planetas pediriam ser links (mais trabalho) |
| Redundância com Works | Nenhuma | Alta |
| Manutenção | Função parametrizada | Depende de recortes e de direitos de imagem |
| Plano B de desempenho (canvas) | Fácil (formas simples) | Mais difícil (imagens) |

**Recomendação técnica: A como Hero.** Mais leve, sem dependência de imagem, melhor no mobile, e a abstração carrega o conceito sem competir com a palavra-cena. A ideia orbital de B tem valor como navegação de obras e pertence à seção Works. **A escolha é sua; não decidi.**
