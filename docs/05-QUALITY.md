# Qualidade: testes, validação visual, acessibilidade, desempenho, SEO

Princípio herdado do método: build passando não é entrega. Cada etapa só fecha com validação visual nas quatro larguras.

## 1. Pirâmide de testes

| Nível | Ferramenta | O que cobre | Onde |
|---|---|---|---|
| Unitário | Vitest (ambiente `node`) | Lógica pura: integrador de mola (determinismo, repouso, overshoot), construtor da string de `clip-path`, conversão de coordenadas com deslocamento de rolagem, governador (sequências sintéticas de `dt`), validação de contato, asserções de conteúdo (4 etapas e 7 subetapas, 4 obras, nenhuma sem `source`), divisão de texto, `lib/math` | `tests/unit` |
| Integração | Vitest + Testing Library (jsdom) | `RevealScope` renderiza plano + revelado com mesmo texto, `aria-hidden` e `inert` na revelada, sem IDs duplicados; `getContactChannels` e a Connection sem canal; `MotionProvider` monta/desmonta sem vazamento (GSAP mockado onde preciso); `useSceneTimeline` reverte | `tests/integration` |
| E2E e visual | Playwright (Chromium; WebKit e Firefox pontuais) | Cenas reais, quatro larguras, estados, reduced motion, sem JS, hidratação, overflow, teclado | `tests/e2e` |
| Acessibilidade | `@axe-core/playwright` + checagem manual | Regras WCAG 2.1 AA, ordem de foco, contraste por par | `tests/e2e/a11y` |
| Desempenho | Playwright + CDP | Quadros da lente sob throttle, long tasks, bundle | `tests/e2e/perf` + `scripts/budget.mjs` |

Jsdom **não** mede layout nem pintura: nada de asserção visual ali.

## 2. Playwright: configuração e recursos

- Um worker, só Chromium por padrão (RAM). Projetos: `desktop-1440`, `desktop-1024`, `tablet-768`, `mobile-390` (DPR 2, `hasTouch`), `reduced-motion`, `no-js` (`javaScriptEnabled: false`).
- **Navegador**: o pacote 1.65.1 espera o build 1254; a máquina tem 1181/1243. Plano: `executablePath` apontando para o headless shell 1243 (validado no spike) até haver autorização para `playwright install chromium`.
- **Estado final determinístico**: parâmetro `?capture` renderiza a cena no estado final (sem RAF nem IntersectionObserver), como já validado em projetos anteriores. Rolagem programática com `scroll-behavior:auto` e Lenis desligado em `?capture`.
- `document.fonts.ready` antes de medir overflow e antes de capturar.
- O script `qa-capture.mjs` do método (`web-engineering-system`) serve de base: dobra e página inteira por largura, reduced motion, overflow, imagens quebradas e erros de console.

## 3. Validação visual (390, 768, 1024, 1440)

1. Para cada cena e largura: captura da dobra e da cena inteira no estado final **e** nos estados-chave (Manifesto 0/55/100%, Process por etapa, Capabilities queda/assentado, lente ativa).
2. Comparação com o quadro do Figma correspondente (mapa em `figma/sync-manifest.json`): conferir posições com `getBoundingClientRect` contra os valores do Figma e abrir as duas imagens lado a lado.
3. Regressão: `toHaveScreenshot` com tolerância pequena só em cenas estáticas (`?capture`); elementos animados mascarados.
4. Critério de saída por etapa: sem overflow horizontal, sem imagem quebrada, sem erro de console nem aviso de hidratação, contraste dos pares documentados.

## 4. Acessibilidade

| Item | Verificação |
|---|---|
| Contraste | Tabela do Figma A2: `#666` e Lime 800 só em texto ≥ 24 px; estado final sempre pleno. Teste unitário lê os tokens e recalcula as razões |
| Teclado | Ordem do DOM = ordem de leitura; skip link; foco 2 px sempre visível, inclusive sobre a camada revelada; lente encaixa no elemento focado |
| Leitor de tela | Camada revelada `aria-hidden` + `inert`; um `h1`; landmarks; links com nome claro (“Abrir estudo: …”); lista de capacidades semântica independente da física |
| Movimento | `prefers-reduced-motion` coberto por projeto de teste; nada pisca; sem animação infinita que não possa parar |
| Toque | Alvos ≥ 44 px; gesto alternativo por toque simples |
| Idioma | `lang="pt-BR"` |
| Ferramentas | axe-core por cena e largura (sem violações “serious/critical”); revisão manual com `design:accessibility-review` |

## 5. Desempenho

Orçamentos propostos [R, a confirmar em M0/M1]:
- JS inicial ≤ 260 KB gzip na home (medido em M0: framework ≈ 170 KB + GSAP/ScrollTrigger/Lenis ≈ 50 KB; a casca de M0 fechava em ≈ 222 KB; em M1, com o ScrollTrigger carregado sob demanda, a home inicial mede 211,6 KB). O orçamento anterior de 170 KB não cabia nem o framework sozinho.
- LCP ≤ 2,5 s em perfil móvel simulado; CLS = 0; INP bom.
- Lente: p95 de quadro ≤ 16,7 ms a 60 Hz em Ø 320 a 800, sob throttle de CPU 4× (CDP) em perfil móvel.
- Sem tarefas longas (> 50 ms) durante interação contínua.

Como: `scripts/budget.mjs` lê o build e falha acima do orçamento; teste de perf repete o spike de quadros da lente dentro do app e salva JSON; Lighthouse via `npx` no QA como experimento (sem dependência fixa).

## 6. SEO

Verificado por teste e2e: título, descrição, `lang`, canonical (com URL configurada), OG, `robots`, `sitemap`, `h1` único, hierarquia sem saltos, texto real no HTML do servidor (sem JS), alt de imagens, JSON-LD válido e sem dados inventados.

## 7. Erros e fallbacks (testados)

Sem JS, reduced motion, falha de imagem, falha de fonte (bloqueio por rota), contato ausente, Lenis indisponível, rota inexistente, erro de renderização forçado em cena. Cada caso tem um teste e2e que afirma o estado seguro.

## 8. RAM limitada (7,2 GB total, ~0,6 GB livre na medição)

- Rodar uma coisa pesada por vez: dev server **ou** build **ou** Playwright. Não em paralelo.
- `NODE_OPTIONS=--max-old-space-size=3072` nos scripts de build e dev (PowerShell); medir o pico de RSS em M0 e ajustar.
- Turbopack é o padrão do Next 16; comparar o consumo com `--webpack` em M0 e fixar o que for mais leve nesta máquina.
- Playwright com 1 worker, sem `fullyParallel`, fechar contexto a cada teste.
- Imagens do pipeline processadas em série (sharp com `concurrency(1)`).
- Fechar Figma desktop e navegadores durante build e e2e.
- Scripts npm separados: `check` (tsc + eslint + unit), `build`, `e2e` — nunca encadeados em paralelo.
