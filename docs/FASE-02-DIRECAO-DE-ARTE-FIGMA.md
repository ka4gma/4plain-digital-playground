# 4PLAIN Digital Playground — Fase 02: direção de arte no Figma

Arquivo Figma `aUAXsTdOmQ82XpDjuRX77t`, página nova **Digital Playground** (`210:112`). Status: **para aprovação**. Nenhum código Next.js foi iniciado. Nada foi publicado.

## Mapa da página (seções)

| Seção | Conteúdo |
|---|---|
| 00 Capa e índice | Capa `230:385` com a lente aplicada ao nome do conceito |
| A Direção de arte | A1 conceito · A2 cor, contraste e modos · A3 tipografia · A4 grade e espaço · A5 anatomia e física da lente |
| B Tokens e componentes | Componentes PS/Chip, PS/Cursor, PS/NavLink, PS/WorkRow + documentação B1 (tokens), B2 (estilos de texto), B3 (componentes) |
| C Desktop · 6 cenas | Entrance (carregando, íris, plano, lente ativa, leitura anotada) · Manifesto ×3 · Works (índice + 4 obras) · Process ×4 · Capabilities ×2 · Connection |
| D Mobile · 390×844 | Entrance ×4 (inclui lupa no dedo e “segurar abre”) · Manifesto ×2 · Works (índice + 4 obras) · Process ×4 · Capabilities · Connection |
| E Lente · protótipo | `PS/Lens Hero` (16 variantes), `PS/Lupa no toque` (9), sequência de abertura (5 quadros) e três pontos de partida de fluxo |
| F Estados de interação | Cursor, componentes, reduced motion e fallbacks |
| G Transições | 4 storyboards (íris, cena a cena, abrir obra, onda) |
| H Motion | Linguagem, matriz (18 linhas), estados e integrador da lente, limitações |
| Assets | 4 imagens usadas (retrato, logotipo 4P, 2 mocks do estudo Personal Trainer) |

## Decisões de direção (resumo)

- **Conceito PLAIN SIGHT.** A lente é a tese: o plano (cinza, contorno) vira revelado (sólido, cor, imagem) onde o visitante olha. A camada revelada é cópia decorativa do conteúdo que já existe, legível, na camada plana.
- **Modos de variável.** A coleção `Playground — Lens` tem 4 modos (Plain, Revealed, Plain on Lime, Revealed on Lime). O interior da lente é a mesma camada com o modo `Revealed` aplicado. Isso vira escopo de custom properties no CSS.
- **Tokens da 4plain preservados.** Todos os valores novos são alias dos Primitives existentes. Nenhuma coleção, estilo ou componente existente foi alterado.
- **Works honesto.** Quatro estudos conceituais, com imagens dos próprios projetos: Método Eixo, Bicho de Casa, Personal Trainer (nome ainda [NOME]) e Bio 4plain. Nota de que nenhum é trabalho de cliente.
- **Process em 4 etapas** (Diagnosticar, Direcionar, Construir, Refinar e entregar). Justificativa: condensam as 7 fases do método de trabalho da 4plain; cada etapa termina em uma aprovação do cliente; o objeto do diagrama sobe de fidelidade (pontos → contorno → sólido → cor), mostrando o processo em vez de descrevê-lo. Etapas e entregas são **proposta**, a confirmar.
- **Capabilities** derivadas dos serviços já documentados (Fundação Digital, Turbo Criativo, sites e hospedagem, front-end, motion). Lista **a confirmar**.
- **Mobile projetado para toque.** Lupa Ø 208 a 144 px acima do dedo (haste de 2 px), segurar abre, varredura automática sem dedo, alvos ≥ 44 px.

## Integridade do arquivo (verificada)

Fingerprint (id, nome, tipo, geometria, fills, efeitos, texto) comparado antes e depois:

| Nó | Nós | Hash antes | Hash depois |
|---|---|---|---|
| `1:2` | 82 | 9d602209 | 9d602209 |
| `17:2` | 108 | f8f6cb2c | f8f6cb2c |
| `17:3` | 112 | 70c793c4 | 70c793c4 |
| Página `0:1` (topo, 19 nós, 2459 descendentes) | | b4d5758d | b4d5758d |
| Page 2 `7:2` (12 nós, 45032 descendentes) | | 9c39f29d | 9c39f29d |
| Página `bicho de casa` (1 nó, 245 descendentes) | | 130855a1 | 130855a1 |

Coleções existentes inalteradas: Primitives 13, Color 26, Spacing & Radius 31. Criado: página, coleções `Playground — Lens` (7 variáveis × 4 modos) e `Playground — Static` (35), 16 estilos de texto, componentes `PS/*`.

## Pontos para o usuário

1. **Versão manual do arquivo não foi salva** (o MCP não suporta; o usuário dispensou). O estado anterior só é recuperável pelo histórico automático do Figma.
2. Usei instâncias de `CtaButton` (21:24) e `ContactButton` (20:32, 20:37, 20:46) na Connection, sem alterar os componentes.
3. A página `0:1` hoje se chama “carrossel” e há outras páginas no arquivo (“4plain site”, “bicho de casa”, “Método Eixo — Reconstrução”) que não estavam nas notas da biblioteca. Não foram tocadas.

## Limitações documentadas (H4)

Figma não segue cursor continuamente (15 posições + Smart Animate com mola); não há máscara dinâmica (clip por frame com camada contrarregistrada); drag e física não existem no protótipo (zonas de toque e dois estados); scrub de rolagem não é prototipável (3 estados por cena). Alternativas e riscos de performance estão no quadro H4.

## Pendências de decisão para a Fase 03

Conteúdo final de Process e Capabilities; copy de Manifesto e Connection (propostas); endereço de e-mail e mensagem do WhatsApp; vetorização do logotipo 4P; licença de auto-hospedagem de Anton e Poppins; física em DOM com molas ou lib leve; Vercel Hobby × uso comercial; TypeScript 7 × Next 16.
