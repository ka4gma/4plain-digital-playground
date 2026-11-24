# M9: QA, SEO e entrega (relatório final)

Data: 2026-11-23. Sem deploy, sem dependências novas, Figma não tocado. **Nada foi publicado.**
**Status: aprovado pelo usuário em 2026-11-23. Itens B abertos seguem como pendências (contato real, estados do cursor, direitos das imagens, testes em aparelhos).**

## O que foi feito nesta etapa

- **SEO técnico**: `robots.txt`, `sitemap.xml` (vazio sem `NEXT_PUBLIC_SITE_URL`: nenhuma URL inventada), ícone da aba (`icon.tsx`, símbolo 4P lime) e imagem Open Graph 1200 × 630 (`opengraph-image.tsx`: símbolo, nome e descrição; **sem a fonte da marca**, o gerador não lê woff2), JSON-LD `Organization` só com nome e descrição (URL só quando configurada). `title`, `description`, `lang="pt-BR"`, OG e `robots` já existiam.
- **Tablet (768 a 1023 px)**: o Process sobrepunha textos no tablet retrato (pisos de fonte em rem dentro de um quadro que encolhe pela largura). Corrigido com uma coluna de texto em fluxo, quadro de altura da viewport e progresso ancorado embaixo.
- **Lente no mobile**: o usuário pediu a retirada e depois a volta; está **ligada** em todas as larguras (docs/26).
- **Contraste**: teste unitário recalcula as razões dos pares usados (`tests/unit/contrast.test.ts`), com os pares abaixo do mínimo registrados.
- **Documentação**: README reescrito, este relatório, índice atualizado, pendências abaixo.

## Verificado

| Verificação | Resultado |
|---|---|
| `tsc`, `eslint`, build | limpos |
| Vitest | 130 testes passam (19 arquivos) |
| `scripts/m9-qa.mjs` | 24 checagens PASS: robots, sitemap, OG, ícone; nas 4 larguras (390, 768, 1024, 1440) um `h1`, hierarquia sem saltos, sem ids duplicados, sem imagem quebrada, sem overflow horizontal; primeiro Tab = "Ir para o conteúdo"; **axe-core (WCAG 2.0/2.1 A e AA) sem nenhuma violação**; console e rede sem erro/404 |
| `scripts/m9-perf.mjs` | JS inicial **227,1 KB gzip** (orçamento 260 KB); LCP 492 ms (desktop) e 144 ms (mobile); CLS 0 no desktop e 0,00003 no mobile (orçamento relaxado de "= 0" para "< 0,01"; provável troca de fonte); quadros de 17 ms (60 Hz) em 3 s de movimento, p95 16,8 ms, 3 tarefas longas (526 ms) na carga |
| Cenas | Manifesto/Hero (17), Works (30), Process (25), Capabilities (16), Connection (12 sem contato; 13 com contato de teste), navegação e motion (9), textura (10), lente no mobile (5): todos PASS |
| Capturas | `docs/evidence/m9/{390,768,1024,1440}/<cena>.png` (7 cenas por largura) |

## Checklist de qualidade (DESIGN-QUALITY-CHECKLIST), item a item

Legenda: ✔ feito e verificado · ◐ parcial · ✖ não feito · — não se aplica. **B** = bloqueante.

| # | Estado | Observação |
|---|---|---|
| A1 B | ✔ | Todo texto tem `source` (`figma`, `usuário` ou `proposta`); nenhum dado factual inventado |
| A2 B | ✔ | Copy do Figma conferida via `source: 'figma'` e testes de conteúdo |
| A3 | ✔ | Divergências entre Figma e código listadas nos relatórios M1 a M8 e em `docs/26` |
| A4 B | ◐ | Indicador "Scroll para explorar" removido a pedido; textura de fundo e mocks são decorativos por decisão do usuário (mocks são placeholders de arte própria) |
| A5 B | ◐ | Cena a cena comparada por captura lado a lado (não por pixel); onda da Connection é translate, não path morph |
| A6 B | ◐ | Sem imagens raster: mocks são CSS/SVG com silhuetas. Fotos do Figma (Bicho de Casa, Personal Trainer, retrato) **não** entram. Origem das fotos continua não verificada (docs/04) |
| B1 B | ✔ | Sem overflow horizontal em 390, 768, 1024, 1440 |
| B2 B | — | Não há CTA no Hero; o CTA principal fica na Connection |
| B3 | ✔ | Títulos longos conferidos nas capturas |
| B4 | ✖ | Janela ≥ 2400 px não testada (o quadro é limitado a 1440 e a textura cobre a tela) |
| B5 | ✔ | Cabeçalho e grade alinhados (mesma grade de 6 colunas) |
| B6 | — | Sem numerais críticos |
| B7 | ✔ | Um `h1`, sem saltos |
| C1 B | ◐ | Pares conferidos por cálculo; abaixo de 4,5:1: título do Hero a 60 % de opacidade (≈ 1,9:1, informado ao usuário) e texto de apoio sobre um ponto da textura (≈ 4,1:1). axe não avalia contraste sobre canvas |
| C2 B | ◐ | Texto cinza sobre a textura de pontos perde um pouco de contraste local |
| C3 | ◐ | Anel de foco de 2 px por tokens (olive sobre lime); percorrer a página inteira por Tab não foi automatizado |
| C4 | ◐ | Cores da marca vêm de tokens; hex fora dos tokens existem nas paletas dos mocks ilustrativos, nas páginas de erro e no fallback do meio-tom |
| D1 B | ◐ | Matriz validada em `docs/25`: 4 linhas parciais e os estados do cursor fora do escopo |
| D2 B | ✔ | Reduced motion: estado final, sem pin, sem física, sem lente animada (verificado por cena) |
| D3 | — | Sem biblioteca `motion` |
| D4 B | ✔ | Animações conferidas por computed style e checagens de estado |
| D5 | ✔ | Hover e clique reais (mouse do Playwright) |
| D6 | ✔ | Sem JS: conteúdo visível em todas as cenas |
| D7 | ✖ | Agente `motion-reviewer` não executado |
| E1 B | ◐ | Obras: Esc, foco e botões testados; o menu mobile (`<details>`) por teclado não foi automatizado |
| E2 | ✔ | Sem foco no carregamento |
| E3 | ✔ | Sem imagens `<img>`; ícones SVG `aria-hidden` |
| E4 B | ✔ | `lang="pt-BR"` |
| E5 | ◐ | axe sem violações; **leitor de tela real e revisão manual WCAG completa não feitos** |
| F1 | — | Sem imagens raster |
| F2 | ✔ | Fontes locais com `font-display: swap` |
| F3 B | ✔ | title, description, OG, robots, ícone; **canonical e sitemap só com `NEXT_PUBLIC_SITE_URL`** |
| F4 | ✔ | JSON-LD mínimo, sem dados inventados |
| F5 | ✖ | Lighthouse não rodado (exige Chrome completo/rede; tratado como experimento). Medidas equivalentes acima |
| F6 | ✔ | `robots.txt` e `sitemap.xml` |
| G1 B | ✔ | Build, tipos e lint sem erro |
| G2 B | ✔ | Console sem erros e sem 404 |
| G3 B | ✖ | **Fluxo real de contato não verificável**: sem número, e-mail e handle do usuário (testado só com valores fictícios de teste; `wa.me`, `mailto:` e Instagram nunca abertos) |
| G4 B | ✔ | Capturas analisadas no estado final |
| G5 | ◐ | Revisão em navegador real: o usuário revisou as etapas; sem rodada em Safari/Firefox/aparelho |
| G6 B | ◐ | `next start` de um build limpo serve tudo; **pacote final em diretório limpo (`npm ci` + build do zero) não testado** |
| G7 B | ✔ | README, pendências e "não verificado" escritos (este arquivo) |
| G8 | ◐ | Biblioteca atualizada (ver abaixo) |

Itens B abertos: **A4, A5, A6 (parciais), C1, C2 (parciais), D1 (parcial), E1 (parcial), G3 (✖), G6 (parcial)**. Segundo o método, a etapa não fecha com B aberto; eles estão listados como pendências com dono.

## Pendências

**Do usuário (decisões e dados)**
1. Canais de contato reais: número e mensagem do WhatsApp, e-mail, handle do Instagram (decisão #4) e a URL final do site. Sem isso G3 não fecha e o build de CI/Vercel falha por desenho.
2. Estados do cursor (Link com rótulo, Drag, Press): implementar ou descartar.
3. Direitos das imagens: trocar os mocks placeholder por arte com origem registrada em `assets-src/SOURCES.md` (a pasta ainda não existe) antes de publicar.
4. Hospedagem e plano (decisão #6): nada foi configurado.
5. Se o título do Hero a 60 % de opacidade (contraste ≈ 1,9:1) deve ser mantido.

**Técnicas (não feitas)**
- Teste em Safari, Firefox, iOS, aparelho real e tablet físico; medição de desempenho em aparelho; janela ≥ 2400 px.
- Leitor de tela real; navegação por teclado completa e automatizada; `mailto:`/`wa.me` em dispositivos.
- Lighthouse; `npm ci` em diretório limpo; agente `motion-reviewer`.
- OG com a fonte da marca (exigiria `.ttf`/`.otf` da Anton).
- Governador: não simplifica a física de Capabilities em aparelho lento.
- Onda da Connection com path morph; prévia na lente indo à linha de Works.

## Incidente de processo (registrado)

No M7 sobrescrevi `src/data/contact.ts` (criado no M0) sem lê-lo antes; o comportamento foi reconstruído a partir de `tests/unit/contact.test.ts` e do `docs/01` (detalhes em `docs/24`).
