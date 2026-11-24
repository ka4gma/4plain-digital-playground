# 4PLAIN Digital Playground — Fase 01: auditoria, direção e arquitetura

Data: 2026-11-17. Status: **proposta para aprovação**. Nada foi implementado, instalado ou alterado no Figma.
Marcação: **[F]** fato observado · **[H]** hipótese · **[R]** recomendação · "não verificado" quando não houve checagem.

---

## 1. Diagnóstico do ambiente

| Item | Resultado |
|---|---|
| Sistema | Windows 11 Home, Git Bash. Node **24.22.1**, npm **11.19.1**, git 2.56. Sem pnpm. [F] |
| Hardware | Ryzen 5 7535HS, RTX 3050 Laptop + AMD Radeon iGPU, **7,2 GB de RAM (0,6 GB livres na medição)**, 92,6 GB livres em C:. [F] |
| Projeto existente | **Nenhum** para o Playground. Sem repositório, sem pasta. `C:\Projetos` tem 11 projetos (figma-page1, lp, fisio-jessica-redesign etc.); `C:\4plain` tem as landings estáticas (bio, fundacao-digital, turbo-criativo) e o deploy `_deploy-vercel`. Nada será sobrescrito. [F] |
| Figma MCP | **Conectado.** Usuário `kau`, assento Full no time "Kauã Ribeiro's team". Arquivo `aUAXsTdOmQ82XpDjuRX77t` lido com sucesso (metadata, screenshot, variable defs). [F] |
| Vercel MCP | Autenticado, conta **hobby**, time `team_VwipUXa10RxrFS3pygtoEavS`. Nada publicado. [F] |
| Biblioteca `designer zika` | Consultada: dashboard, Figma Page 1 (Design System, Motion), Aprendizados (Figma, Ambiente, Playwright, Preloader), Padrões. Não há referência analisada de portfólio experimental, Next.js, GSAP ou Lenis. [F] |

### Figma: estado verificado

- Página `0:1` (hoje chamada **"carrossel"**): contém `1:2` (frame original 1440×1318), `17:2` (seção Components 1440×636), `17:3` (v2 1440×1318). [F]
- `17:2` tem 10 ícones, `IconBadge` (5 variantes), `ContactButton` (3), `Avatar`, `CtaButton`, `LinkCard`, `Footer`. [F]
- Há também frames "CARROSSEL" de 25920×2880, mockups do Método Eixo e ícones `zoom_*` na mesma página, **ausentes das notas da biblioteca** sobre o Figma Page 1. Não serão tocados. [F]
- Page 2 (`7:2`, "protegida" nas notas) **não foi reaberta** nesta sessão (45 mil descendentes). Não verificado.
- Variáveis (via `get_variable_defs` em `17:3`): `#cbd32f`, `#050505`, `#121404`, neutros `#f5f5f5 #e8e8e8 #b8b8b8 #8a8a8a #666 #2a2a2a #1a1a1a`, lime-800 `#696d18`. Anton 26/16 px, Poppins 12,5 a 15,5 px. [F]
- **O design system atual é de uma página de links.** O maior estilo de texto é Anton 26 px. Não existem tokens de escala display, de espaçamento de seção nem de motion no Figma (motion existe só em `tokens.css` do figma-page1). [F]

### Skills e ferramentas relevantes

- Método: `web-engineering-system` (carregada, rege as fases). Design: `impeccable`, `motion-art-direction`, `animation-principles`, `shot-composition`, `color-motion`, `design:design-critique`, `design:accessibility-review`. Motion: `motion` (+ MCP `motion` com docs e componentes), agente `motion-reviewer`. Figma: `figma-use`, `figma-design-to-code`, `figma-generate-design`. Verificação: `superpowers:verification-before-completion`, `impeccable audit`. [F]
- Browser: painel embutido (funcionou nesta sessão), Playwright MCP, Claude in Chrome, Agent Desktop. Playwright como pacote só existe em `C:\Projetos\fisio-jessica-redesign`; navegadores já baixados em `%LOCALAPPDATA%\ms-playwright` (chromium 1181/1243, firefox, webkit). Compatibilidade de versão com um Playwright novo: não verificado. [F]
- Limites registrados na biblioteca (2026-10/11, não revalidados hoje): Playwright MCP roda com DPR 2 e grava só dentro de `C:\Projetos\figma-page1`; painel do browser escondido devolve screenshot em branco; `use_figma` não devolve valores (ler por `get_metadata`/`get_screenshot`). [F, de nota]

### Pacotes candidatos (versões lidas do npm hoje; nada instalado)

| Pacote | Versão | Compatibilidade verificada |
|---|---|---|
| next | 16.4.6 | peer React `^19`, Node ≥ 20.9 ✔ |
| react / react-dom | 19.3.1 | ✔ |
| gsap | 3.15.1 | licença "standard no charge" (campo do npm). **Texto da licença não lido.** |
| @gsap/react | 2.1.2 | peer gsap ^3.12.5, react ≥17 ✔ |
| lenis | 1.3.27 | MIT ✔ |
| three | 0.187.0 | MIT |
| @react-three/fiber | 9.8.2 | peer `react >=19 <19.4`, ✔ com 19.3.1 |
| @react-three/drei | 10.7.9 | peer ✔ |
| typescript | 7.0.2 (latest), 6.0.3 (<7) | figma-page1 usa 7.0.2. **Next 16 com TS 7: não verificado.** [R] fixar 6.0.3 até testar. |

### Referências observadas (breve, sem análise completa)

Duas páginas abertas no painel embutido. Status na biblioteca: seriam `salva`, não `analisada`; **não criei notas**.

| | lusion.co [F] | locomotive.ca [F] |
|---|---|---|
| Estrutura | Pré-loader com barra de progresso, 3 `<canvas>`, rolagem sem altura de documento (`scrollHeight` 0) | 2 canvas, `scrollHeight` 5753, classe `lenis` no `<html>`, loader "is-first-loading" |
| Tipografia | Aeonik + IBM Plex Mono + fonte própria | HelveticaNowDisplay + fonte própria |
| Stack | Bundle único gerado por Astro (`/_astro/`); nenhuma lib exposta em `window` → **não verificado** o que usam | `vendors.js` + `app.js`; Lenis confirmado pela classe |
| Interpretação [H] | WebGL como identidade; custo alto de implementação | Rolagem suave DOM + texto cinético; mais viável para o nosso caso |

Princípios extraídos (não layouts): a abertura é parte da narrativa (loader com conteúdo, não spinner); canvas só onde carrega a ideia; rolagem suave como camada de base, não como efeito. Uma referência isolada não vira regra.

### Divergências e pontos de atenção

1. **Identidade em dois sistemas.** O Figma Page 1 usa Anton + Poppins + lime/preto. As landings em código (`C:\4plain\turbo-criativo`, `fundacao-digital`) usam **BigNoodleTitling + papel `#F1F0E9`**. O briefing manda Anton/Poppins. [F] Seguirei o briefing; confirmar que o Playground é a nova referência da marca.
2. **Contraste.** `#2a2a2a` sobre `#050505` = **1,42:1**; `#666` = 3,55:1 (só passa em texto grande ≥ 24 px); lime-800 = 3,69:1; `#8a8a8a` = 5,90:1 ✔. Isso limita o estado "apagado" do Manifesto. [F, calculado]
3. **Vercel Hobby.** O plano Hobby é para uso pessoal/não comercial [H, conhecimento geral, não conferi os termos atuais]. Portfólio de estúdio pode contar como comercial. Decisão antes do deploy.
4. **RAM.** 0,6 GB livres com Figma/Claude abertos. `next dev` + Chromium + WebGL pode paginar. [R] medir antes de decidir Turbopack × webpack e limitar Three.js.
5. **TS 7 + Next 16** não testado (acima).

---

## 2. Recursos disponíveis (resumo)

Figma MCP (leitura e escrita), browser embutido + Playwright para validação, Motion MCP (docs), Vercel MCP (autenticado, sem uso até pedido), biblioteca de conhecimento, pipeline `qa-capture.mjs` do método (390/768/1024/1440, reduced motion, overflow, erros de console). Imagens da marca em `C:\4plain\images` (logos, foto do Kauã 142 KB) e fontes (BigNoodleTitling, **não** usada no Playground).

---

## 3. Direção de arte

### Conceito: **PLAIN SIGHT** (à vista de todos)

O Figma já diz o que a 4plain faz: *"Design e comunicação para negócios que precisam ser percebidos pelo seu valor"* [F, `17:3`]. O Playground transforma essa frase em mecânica. **O mundo começa plano** (cinza, sem hierarquia, sem cor) **e a atenção do visitante revela valor**: o cursor é uma lente de percepção. Tudo o que a lente toca ganha contraste, cor e forma. É a tese da marca experimentada na pele, não uma metáfora decorativa.

Por que serve: o efeito tem função (dizer "percepção de valor"), usa os tokens existentes (cinzas → lime), e degrada bem (sem cursor, a rolagem faz o papel da lente).

### Linguagem visual

- **Brutalista-editorial:** grade visível em momentos-chave (linhas de 1 px `#2a2a2a`), blocos de texto recortados, sangria total, números grandes, alinhamentos propositalmente assimétricos (colunas 5/7, 3/9), sem cards arredondados genéricos. O `LinkCard`/`CtaButton` do Figma ficam restritos à seção Connection, onde o contexto é o mesmo (links).
- **Cinematográfico:** cenas com enquadramento fixo (pin), cortes por abertura circular e por *wave* (a onda do hero do `17:3` vira o divisor/transição entre cenas, reaproveitando um elemento real do sistema).
- **Cor com função:** `#050505` fundo; `#f5f5f5` texto; **lime `#cbd32f` só para "valor percebido"** (o que a lente revelou, o CTA, o estado ativo). Quando tudo é lime, perde a função. A inversão total para lime ocorre **uma vez**, em The Connection (espelha o corpo lime do Figma). Sem gradientes.
- **Ink `#121404`** apenas como texto sobre lime (11,44:1 ✔).

### Hierarquia tipográfica (Anton + Poppins, sem fonte nova)

| Papel | Fonte | Escala proposta [R] |
|---|---|---|
| Display XXL (palavra-cena) | Anton | `clamp(5.5rem, 24vw, 24rem)`, caixa alta, entrelinha 0.82 |
| Display L (títulos de seção) | Anton | `clamp(3rem, 11vw, 10rem)`, 0.88 |
| Heading (nome de obra, passo) | Anton | `clamp(1.75rem, 4vw, 3.5rem)`, 0.95 |
| Corpo | Poppins 400/500 | 16–18 px, 1.55, medida ≤ 62ch |
| Rótulo/meta | Poppins 500 | 12–13 px, caixa alta, tracking 0.08em (**estático**, não animar) |

Anton só tem peso 400 [F, `@fontsource/anton`]: o "cinético" vem de **transform** (escala Y, rotação, deslocamento por letra), não de variação de fonte. Texto de apoio usa `#b8b8b8`/`#8a8a8a`; `#666` só em ≥ 24 px ou como ornamento sem informação.

### Seções (composição)

1. **The Entrance.** Pré-loader com conteúdo: tela preta, "4PLAIN" gigante em cinza-contorno (plano). Progresso = abertura da lente (anel cresce de 0 a tela cheia). Ao abrir, o logotipo se preenche. Depois: a palavra permanece como cena, e **as letras reagem ao mouse com mola** (repulsão/atração). Frase-tese em Poppins abaixo. Mobile: toque e arraste movem a lente; sem toque, a lente faz uma varredura automática lenta.
2. **The Manifesto.** Cena fixada (pin). O parágrafo-tese começa em `#666` (grande, ≥ 24 px, 3,55:1) e cada palavra "acende" para `#f5f5f5` conforme a rolagem; 3 a 4 palavras-chave acendem em lime. Estado final tem contraste pleno; com `reduced-motion` já nasce no estado final. Copy: parte da bio real; restante **proposta, a aprovar**.
3. **Selected Works.** Índice tipográfico: nomes das obras em Anton enorme, empilhados e deslocados (assimétrico). Hover/foco abre a prévia **dentro da lente**; clique expande a obra em tela cheia (transição de clip-path). Sem grade de cards. Mobile: lista vertical em tela cheia, 1 obra por viewport, com `scroll-snap`. Obras e assets: **pendente de decisão** (seção 6).
4. **The Process.** Quatro cenas verticais (o "4" da marca [H, a confirmar com o usuário]) em que um objeto passa de traço fino (plano) a sólido (valor) conforme o passo. SVG com `pathLength=1` e `stroke-dasharray` (técnica já validada na biblioteca). Etapas reais: **pendente**.
5. **Capabilities.** Capacidades como blocos de texto Anton que **caem e se empilham com física** (colisão, arraste por mouse/toque), e ao assentar viram uma lista legível e acessível (a lista semântica existe no DOM o tempo todo; a física é camada visual). Só aqui física se justifica: o peso dos termos é a metáfora de "valor". Capacidades reais: **pendente**.
6. **The Connection.** Inversão para lime (`#cbd32f`) com texto ink, onda como divisor. Canais já existentes no Figma: WhatsApp, Instagram (`@kau_dsg`), e-mail; destino e mensagem de cada CTA **a confirmar**. Cursor magnético nos CTAs. Rodapé "4PLAIN Studio · 2026" [F, `17:3`].

### Sistema de movimento

- **Princípio:** movimento = atenção. Cada animação responde a *olhar* (cursor/rolagem) ou conta a cena. Nada anima sem gatilho nem sentido.
- **Só `transform`, `opacity` e `clip-path`** (+ `filter` pontual). Nunca animar fundo de seção, `letter-spacing` (erro registrado na biblioteca) ou layout.
- **Tokens de motion** (estendem `tokens.css` do figma-page1): `--ease-out: cubic-bezier(.22,1,.36,1)` (existente), `--ease-in-out-expo` (novo), mola de hover 400/30 (existente), durações: micro 200 ms (existente), base 600, cena 1000–1400.
- **Matriz de movimento** (elemento · gatilho · direção · velocidade) será entregue na Fase 5b antes de codar motion, como exige o método. Já definidos nesta proposta: lente (cursor, contínuo, mola), letras da Entrance (cursor, mola), palavras do Manifesto (scroll, scrub), obras (hover/foco, clip-path), passos do Process (scroll, scrub), blocos de Capabilities (física, arraste), CTAs (cursor, magnético).

### Cursor

`pointer: fine` apenas. Estados: **ponto** 10 px lime (padrão) · **lente** anel ~160 px que revela a camada "valor" (Entrance, Works) · **link** anel + rótulo ("VER", "ABRIR") · **arrasto** (Capabilities) · **oculto** em campos de texto. Cursor nativo **não é escondido** em `input/textarea/select` nem em foco por teclado; o anel de foco (2 px, offset 2 px, tokens existentes) permanece visível sempre. Implementação por delegação de eventos e `data-cursor="..."`, sem estado React por movimento.

### Transições entre cenas

Abertura circular (clip-path, centrada no cursor/CTA clicado) e onda (path morph) entre Manifesto → Works e Process → Capabilities → Connection. Navegação interna por âncora: a lente "fecha e reabre" em ≤ 700 ms, **pulável** (a rolagem direta sempre funciona).

### Experiência mobile (390 a 768)

Sem cursor: a lente vira **toque/arraste** ou varredura automática; hover vira estado de foco/toque. `100svh/dvh`, sem scroll-jacking agressivo, pins só onde há cena (Manifesto), `scroll-snap` em Works. Física de Capabilities com toque. Sem WebGL pesado. O mobile é desenhado primeiro, não adaptado depois.

### Acessibilidade e `prefers-reduced-motion`

Reduced motion: Lenis desligado (rolagem nativa), `scrub` e pins removidos, cursor-lente estático, palavras do Manifesto já acesas, física substituída por lista final. Foco visível, ordem do DOM = ordem de leitura, `h1` único, landmarks, links com destino claro, alvo de toque ≥ 44 px, contraste AA conferido por par (tabela acima).

---

## 4. Arquitetura recomendada

### Stack

Next.js 16 (App Router) · React 19 · TypeScript estrito · CSS Modules · GSAP + ScrollTrigger + `@gsap/react` · Lenis. **Sem** Three.js/R3F nesta etapa; sem Tailwind; sem lib de estado.

Justificativa de **não** instalar Three.js agora: a ideia central (lente, reação ao mouse, física) funciona em DOM + clip-path + GSAP. R3F só se justifica por uma cena 3D concreta, que hoje não existe. Se a Entrance pedir um fundo procedural, **um fragmento WebGL2 escrito à mão (0 dependências)** é a primeira opção (WebGL2 cru já foi validado na biblioteca em ambiente igual a este). Física: lib leve (ex.: matter-js) **só** se um protótipo em DOM/springs não bastar, com import dinâmico apenas na seção.

### Estrutura de pastas

```
4plain-digital-playground/
├─ src/
│  ├─ app/                  layout.tsx, page.tsx, globals.css, opengraph
│  ├─ components/
│  │  ├─ ui/                Button, Link, SplitText, Marquee (reuso do DS)
│  │  ├─ cursor/            Cursor.tsx (ilha client), cursor.module.css
│  │  └─ scenes/            Entrance/ Manifesto/ Works/ Process/ Capabilities/ Connection/
│  │       └─ <Scene>/      index.tsx (server) · <Scene>.client.tsx (ilha) · .module.css · timeline.ts
│  ├─ motion/               MotionProvider.tsx, tokens.ts, useSceneTimeline.ts, spring.ts, reduced.ts
│  ├─ data/                 content.ts (tipado, com marca de fonte: figma | usuário | proposta)
│  ├─ styles/               tokens.css (do Figma), motion.css, reset.css
│  └─ lib/                  utilitários puros (testáveis)
├─ figma/sync-manifest.json (mapa Figma ↔ código, como no figma-page1)
├─ docs/                    DESIGN-SYSTEM.md, MOTION-MATRIX.md, DECISIONS.md
└─ tests/                   unit (Vitest) + e2e/qa (Playwright)
```

### Sistema de animação

- **`MotionProvider` (client, único):** registra plugins do GSAP uma vez, cria **uma** instância de Lenis e a sincroniza com o ticker do GSAP (`lenis.on('scroll', ScrollTrigger.update)`, `gsap.ticker.add`, `lagSmoothing(0)`). Um só RAF no site.
- **`useSceneTimeline(ref, build)`:** envolve `useGSAP({ scope })` + `gsap.matchMedia()` com três ramos (desktop, mobile, reduced). `gsap.context` reverte timelines, ScrollTriggers e listeners no desmonte, cumprindo "lifecycle controlado".
- **Fonte única de tokens:** `tokens.css` ↔ `tokens.ts` ↔ Figma (`sync-manifest.json`).
- **Cursor:** ilha client que usa `gsap.quickTo` e delegação de eventos; sem re-render React.

### Estado

Sem store global. Context mínimo `{ reducedMotion, pointerFine, ready }`. Estado de cursor via atributos `data-cursor` no DOM. Física e posições vivem em refs, fora do React.

### Carregamento e hidratação

Server Components para marcação e conteúdo; ilhas `"use client"` só para movimento. `next/font` com Anton e Poppins (auto-hospedadas, `display: swap`, subset latino). Texto dividido em letras/palavras **no servidor** (spans determinísticos), evitando divergência de hidratação. Estados iniciais ocultos só por CSS sob `html.js` (script inline curto), com **failsafe**: sem JS ou após 4 s, o conteúdo aparece (padrão validado no Turbo Criativo). Nada de `Math.random`/`Date` na renderização. Imagens com `next/image` (AVIF/WebP), `priority` só na dobra. Medição de layout depois de `document.fonts.ready` (padrão da biblioteca). Importação dinâmica para física/WebGL.

### Responsividade e performance

- Larguras de teste: 390, 768, 1024, 1440. `grid` com `minmax(0, 1fr)`, `svh/dvh`, fluid type com `clamp`.
- Orçamento [R, a confirmar na Fase 3]: JS inicial ≤ ~170 KB gzip, LCP ≤ 2,5 s em 4G simulado, CLS 0, 60 fps nas rolagens, `will-change` só durante a animação. Tamanhos de gsap/ScrollTrigger/Lenis: **não medidos** (estimativa [H]: ~45 KB gzip somados).
- Reduzir custo em máquina de 7 GB: sem WebGL por padrão; `next dev` sob medição.

### Estratégia de testes

1. **Build/tipos:** `tsc --noEmit`, ESLint, `next build` limpos (necessário, não suficiente).
2. **Unitário (Vitest)** só para lógica pura: molas, divisão de texto, schema de conteúdo.
3. **Captura mecânica:** `qa-capture.mjs` do método (4 larguras, dobra + página inteira, reduced motion, overflow, imagens quebradas, erros de console, **avisos de hidratação**). Parâmetro `?capture` renderiza o estado final (RAF e IntersectionObserver estragam screenshots headless, [F, biblioteca]).
4. **Validação visual por seção** com capturas abertas e lidas (não só build), em 390 e 1440 no mínimo; estados de rolagem (início, meio, fim de cada pin).
5. **Acessibilidade:** `design:accessibility-review` + checagem de teclado e contraste; axe-core e Lighthouse tratados como **experimento** (sem uso comprovado no método).
6. **Motion:** agente `motion-reviewer` e matriz validada linha a linha.

---

## 5. Plano de execução por etapas (gates do método)

| Etapa | Entrega | Gate |
|---|---|---|
| **F1 Descoberta** (esta) | Auditoria, proposta | Aprovação deste documento |
| **F2 Direção** | Nova página **"Digital Playground"** no Figma (tokens estendidos, tipografia, 6 cenas em 1440 + 390, folha de estados do cursor, matriz de motion). Fingerprint antes/depois de `1:2`, `17:2`, `17:3`, `7:2`. Mock/página-guia | **Aprovação visual** |
| **F3 Arquitetura** | Scaffold em pasta nova, tokens do Figma, `MotionProvider`, cursor base, build limpo | Build + checklist de ambiente |
| **F4 Implementação** | 0 Fundações → 1 Entrance → 2 Manifesto → 3 Works → 4 Process → 5 Capabilities → 6 Connection. Cada seção: código, captura em 4 larguras, comparação com Figma | **Aprovação visual por seção** |
| **F5 Refinamento** | `polish`, `layout`, `typeset`, `adapt`, `design-critique` (máx. 3 rodadas) | Checklist sem item B aberto |
| **F5b Motion** | Matriz aprovada → implementação → validação por linha | Matriz validada |
| **F6 QA** | Auditoria, acessibilidade, performance, reduced motion | Todos os itens B |
| **F7 Entrega** | README, decisões, relatório, biblioteca atualizada. **Deploy só com pedido explícito** | — |

Antes de qualquer mudança estrutural no Figma: o usuário salva uma versão manualmente (o MCP não salva histórico, [F, biblioteca]).

---

## 6. Riscos técnicos e decisões pendentes

### Decisões que preciso de você

1. **Obras (Selected Works):** quais projetos entram e com qual autorização? Candidatos documentados: Fundação Digital, Turbo Criativo, Sites e Hospedagem (4PLAIN), Método Eixo (LP conceitual), Dr. Eduardo Faria (cliente), Fisio Jéssica Klinger, Bicho de Casa (fictício), Prospector. Preciso de nome, ano, papel, links e imagens aprovadas. Não inventarei dados.
2. **Conteúdo de Process e Capabilities:** etapas reais e lista de serviços (hoje só sei de Fundação Digital e Turbo Criativo pelo Figma). O "4 etapas" é hipótese.
3. **Tese e copy:** aprova "PLAIN SIGHT" como conceito e a bio como base do Manifesto? Idioma do site (PT-BR, EN ou ambos).
4. **Marca:** o Playground vira a referência (Anton/Poppins) em vez de BigNoodleTitling/papel das landings?
5. **Pasta e repositório:** sugiro `C:\Projetos\4plain-digital-playground`, com git local. Confirma?
6. **Vercel:** conta Hobby × uso comercial; projeto novo separado do `_deploy-vercel` atual.
7. **Three.js/R3F e física:** concordo em adiar R3F e provar a física em DOM primeiro?
8. **Fonte mono opcional** para metadados: não proponho; manter só Anton + Poppins.

### Riscos

| Risco | Impacto | Mitigação |
|---|---|---|
| RAM 7,2 GB (0,6 livre) | dev lento/travado | medir; fechar apps; sem WebGL por padrão |
| TS 7 × Next 16 não testado | build quebra | fixar TS 6.0.3 até teste |
| Licença GSAP (texto não lido) | restrição de uso | ler gsap.com/standard-license na F3, antes de instalar |
| Contraste do estado "apagado" | ilegível | `#666` só em ≥ 24 px; estado final pleno; reduced motion |
| Scroll-jacking e mobile | UX ruim | pins só no Manifesto; Lenis desligável; teste real em 390 |
| Lente exige cursor | sem equivalente em toque | arrasto/varredura automática definidos |
| Playwright MCP com DPR 2 e escrita restrita | capturas pouco confiáveis | usar script `qa-capture.mjs` com Playwright local |
| Hidratação com texto dividido e RAF | avisos e flash | divisão no servidor; estado inicial em CSS; teste de console |
| Page 1 do Figma hoje tem conteúdo extra ("carrossel") | confusão de nós | trabalhar só em página nova; fingerprint dos nós protegidos |
| Efeito de lente em CSS pode custar fillrate | queda de fps | clip-path/máscara em camada composta; medir na F4 |

### Não verificado nesta fase

Page 2 (`7:2`); limites atuais do Playwright MCP; compatibilidade navegador/Playwright novo; texto da licença GSAP; tamanhos reais dos bundles; TS 7 com Next 16; termos atuais do Vercel Hobby; stack interna do Lusion; qualquer métrica de performance.
