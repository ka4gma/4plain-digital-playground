# Arquitetura

Next.js 16 (App Router) · React 19 · TypeScript 6 · CSS Modules · GSAP + ScrollTrigger · Lenis. PT-BR. Sem Three.js/R3F (adiados). Sem Tailwind, sem lib de estado, sem lib de UI.

## 1. Estrutura final de diretórios

```
4plain-digital-playground/
├─ CLAUDE.md                      regras só deste projeto
├─ README.md                      como rodar, scripts, decisões resumidas
├─ .env.example                   canais de contato e flags (sem valores reais)
├─ docs/                          estes documentos
├─ figma/
│  ├─ sync-manifest.json          mapa nó do Figma ↔ componente de código (fonte de verdade)
│  └─ tokens.figma.json           export manual das variáveis (coleções Lens e Static)
├─ assets-src/                    originais (não vão para o bundle; ver §6)
├─ public/
│  ├─ img/                        derivados otimizados (gerados)
│  └─ licenses/                   OFL.txt de Anton e Poppins
├─ scripts/
│  ├─ build-assets.mjs            sharp: AVIF/WebP, dimensões, manifesto
│  ├─ sync-tokens.mjs             tokens.figma.json → src/styles/tokens.css
│  ├─ check-contact.mjs           valida variáveis de contato no build de produção
│  └─ budget.mjs                  falha se o JS inicial passar do orçamento
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx               <html lang="pt-BR">, fontes, MotionProvider, metadata
│  │  ├─ page.tsx                 compõe as seis cenas (server)
│  │  ├─ error.tsx · global-error.tsx · not-found.tsx
│  │  ├─ robots.ts · sitemap.ts · icon.* · opengraph-image.*
│  │  └─ globals.css              importa src/styles/*
│  ├─ features/
│  │  ├─ lens/
│  │  │  ├─ RevealScope.tsx       (server) renderiza plano + revelado
│  │  │  ├─ LensController.tsx    (client) liga motor, DOM e eventos
│  │  │  ├─ engine/               spring.ts · pointer.ts · scan.ts · magnet.ts · governor.ts · clip.ts
│  │  │  ├─ lens.module.css
│  │  │  └─ types.ts
│  │  ├─ cursor/                  Cursor.tsx (client) + cursor.module.css
│  │  ├─ preloader/               Preloader.tsx · preloader.module.css · progress.ts
│  │  ├─ nav/                     SiteNav.tsx · NavLink.tsx
│  │  └─ scenes/
│  │     ├─ entrance/             Entrance.tsx (server) · Entrance.client.tsx · entrance.module.css · entrance.timeline.ts · art/
│  │     ├─ manifesto/            idem
│  │     ├─ works/                WorksIndex · WorkRow · WorkComposition(×4) · works.timeline.ts
│  │     ├─ process/              idem + ProcessMotif
│  │     ├─ capabilities/         CapabilitiesList (semântico) · physics/ (decisão M6)
│  │     └─ connection/           Connection · ContactActions
│  ├─ motion/
│  │  ├─ MotionProvider.tsx · motion-context.ts · tokens.ts
│  │  ├─ useSceneTimeline.ts · useMotionContext.ts
│  │  ├─ lenis.ts · ticker.ts
│  │  └─ transitions/             iris.ts · wave.ts · openProject.ts · TransitionLayer.tsx
│  ├─ components/ui/              Chip · TextLink · IconButton · SplitText (server) · VisuallyHidden
│  ├─ data/
│  │  ├─ site.ts                  nome, descrição, idioma, URL (de env)
│  │  ├─ content.pt-br.ts         copy tipada, com `source: 'figma' | 'usuário' | 'proposta'`
│  │  ├─ works.ts · process.ts · capabilities.ts
│  │  ├─ contact.ts               canais e leitura de env (ver §7)
│  │  └─ assets.generated.ts      manifesto de imagens (gerado)
│  ├─ styles/
│  │  ├─ tokens.css               GERADO a partir do Figma (não editar à mão)
│  │  ├─ modes.css                escopos [data-lens-layer=…]
│  │  ├─ typography.css · reset.css · motion.css · focus.css
│  ├─ lib/                        env.ts · math.ts · dom.ts · assert.ts
│  └─ types/                      global.d.ts · css-modules.d.ts
└─ tests/
   ├─ unit/                       Vitest
   ├─ integration/                Vitest + Testing Library
   └─ e2e/                        Playwright (+ visual, a11y, perf)
```

Regras de pasta: `features/*` não importa de outra `features/*` exceto por `motion/` e `components/ui/`; `components/ui` não importa de `features`; `data/` não importa de React; `lib/` é puro (sem DOM no escopo do módulo).

## 2. Separação de responsabilidades

| Camada | Responsabilidade | Roda em |
|---|---|---|
| `data/` | Conteúdo e configuração tipados | servidor e cliente (puro) |
| `features/**/X.tsx` | Marcação, semântica, acessibilidade, conteúdo | **servidor** (Server Components) |
| `features/**/X.client.tsx` | Ilha: liga motor/timeline ao DOM | cliente |
| `motion/` | Relógio, rolagem, timelines, transições | cliente |
| `features/lens/engine/` | Matemática da lente (pura, testável) | cliente (módulos sem DOM) |
| `styles/` + `*.module.css` | Aparência, estados, fallbacks | build |

Server Components renderizam tudo o que importa para SEO e leitura. Ilhas `"use client"` são folhas pequenas.

## 3. Contratos principais

```ts
// data/works.ts
export interface Work {
  slug: 'metodo-eixo' | 'bicho-de-casa' | 'personal-trainer' | 'bio-4plain';
  title: string;                    // MÉTODO EIXO
  nature: 'Estudo conceitual' | 'Projeto de estudo';
  year: number;
  scope: string;
  status: string;
  description: string;
  fictional: boolean;               // true em estudos sem cliente
  images: { plain?: ImageAsset; revealed: ImageAsset; focal: { x: number; y: number } };
  source: ContentSource;
}

// data/process.ts
export interface ProcessStage {
  index: 1 | 2 | 3 | 4;
  name: string;                     // DIAGNOSTICAR
  summary: string; delivers: string; approval: string;
  substeps: ReadonlyArray<{ code: `${1|2|3|4}.${number}`; name: string; note: string }>;  // 7 no total
}

// data/contact.ts
export type ChannelId = 'whatsapp' | 'email' | 'instagram';
export interface ContactChannel { id: ChannelId; label: string; href: string; handle?: string }
export function getContactChannels(env: NodeJS.ProcessEnv): ContactChannel[]; // só canais com dado válido

// features/lens
export interface LensOptions { mode: 'pointer' | 'touch'; rest: number; hover: number; open: number; reduced: boolean }
export interface RevealScopeProps { scene: SceneId; render: (mode: 'plain' | 'revealed') => React.ReactNode; className?: string }

// scenes
export type SceneId = 'entrance' | 'manifesto' | 'works' | 'process' | 'capabilities' | 'connection';
export interface SceneProps { id: SceneId }
```

Tipagem: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`. Sem `any` fora de `types/global.d.ts`. Conteúdo validado por funções de asserção escritas à mão (sem lib de schema) em `lib/assert.ts`, rodadas em teste e no build.

## 4. Estilos

- **CSS Modules** por componente; classes sem aninhamento profundo; sem `!important`.
- **Tokens**: `scripts/sync-tokens.mjs` lê `figma/tokens.figma.json` (export das coleções `Playground — Lens` e `Playground — Static`) e gera `src/styles/tokens.css` com os nomes de sintaxe de código do Figma (`--ps-…`). A coleção original (Primitives, Color, Spacing & Radius) continua mapeada pelo `tokens.css` já existente do figma-page1, copiado como referência em `figma/`.
- **Modos**: `modes.css` define as quatro paletas por atributo (`[data-lens-layer="plain"]`, `="revealed"`, e as variantes sobre lime).
- **Tipografia fluida**: `clamp()` e a fórmula de ajuste à largura para a palavra-cena.
- **Foco e movimento**: `focus.css` (anel de 2 px, offset 2) e `motion.css` (durações, easings, `@media (prefers-reduced-motion)`).
- `[hidden]{display:none!important}` explícito no reset (lição da biblioteca).

## 5. Carregamento e hidratação

- Fontes com `next/font/local` a partir dos `.woff2` do `@fontsource` (self-host, `display: swap`, subset latino, `adjustFontFallback`).
- Texto dividido em letras/palavras **no servidor** (spans determinísticos). Nada de `Math.random`/`Date` na renderização.
- Estados iniciais ocultos só por CSS sob `html.motion-ready`, com failsafe de 4 s. Sem JS, o conteúdo aparece.
- Imagens: `next/image` com `sizes`, AVIF/WebP, `priority` só na dobra; dimensões vêm do manifesto gerado.
- Medições de layout só depois de `document.fonts.ready` (padrão da biblioteca).
- Importação dinâmica para o que for pesado (física, se houver). Hero e lente entram no bundle inicial.

## 6. Gerenciamento de assets

| Tipo | Origem | Pipeline | Saída |
|---|---|---|---|
| Logotipo 4P | PNG (sem SVG oficial) | vetorizar uma vez (ver riscos: `potrace` é GPL-2.0, ferramenta de uso único) e conferir pixel a pixel | `public/img/logo-4p.svg` |
| Recortes das 4 obras | exports dos projetos | `build-assets.mjs` com sharp: larguras 640/1024/1600, AVIF+WebP, dimensões | `public/img/works/…` + `assets.generated.ts` |
| Arte do Hero | Alt. A: CSS/SVG inline (sem raster). Alt. B: 4 recortes | idem | — |
| Fontes | `@fontsource` | copiar `.woff2` para `src/fonts/` + `OFL.txt` em `public/licenses/` | `next/font/local` |
| OG image | gerada a partir do Hero aprovado | script único | `app/opengraph-image.*` |

Regra: nenhum asset entra sem origem registrada em `assets-src/SOURCES.md` (autoria, licença). Pendente de verificação: origem das fotos usadas nos mocks do Bicho de Casa e do Personal Trainer.

## 7. Contato (configuração posterior)

Nenhum dado de contato é inventado nem commitado. `.env.example` lista:

```
NEXT_PUBLIC_WHATSAPP_NUMBER=      # formato internacional, só dígitos
NEXT_PUBLIC_WHATSAPP_MESSAGE=     # mensagem pré-preenchida (opcional)
NEXT_PUBLIC_CONTACT_EMAIL=
NEXT_PUBLIC_INSTAGRAM_HANDLE=     # confirmar se é o do estúdio
NEXT_PUBLIC_SITE_URL=             # canonical, OG e sitemap
```

`getContactChannels` devolve só os canais com dado válido (número com 10 a 15 dígitos, e-mail bem formado, handle sem `@`). Sem nenhum canal: a Connection mostra o texto e nenhum botão quebrado, e `check-contact.mjs` **falha o build de produção** para impedir publicar sem contato. Em desenvolvimento, só avisa. O handle `@kau_dsg` existe no Figma (17:3) mas é da bio pessoal: não vira padrão. Veja o quadro B4 no Figma.

## 8. Erros e fallbacks

| Falha | Comportamento |
|---|---|
| JS desligado ou lento | Estado plano completo (CSS); preloader com limite de 4 s |
| `clip-path` sem suporte | Camada revelada nunca aparece (`@supports not`) |
| Lenis falha | Rolagem nativa; log; `ready` segue |
| Fonte falha | Fallback com métricas ajustadas; palavra-cena mede após `fonts.ready` com timeout |
| Imagem falha | `onError` troca por bloco de cor sólida do modo; alt preservado |
| Erro de renderização | `error.tsx` (cena) e `global-error.tsx`; mensagem em PT-BR com ação de recarregar |
| Rota inexistente | `not-found.tsx` com retorno ao início |
| Contato ausente | Ver §7 |
| Quadros lentos | Governador da lente (docs/02-LENS.md §5.7) |

## 9. SEO

- Metadata API: `title`, `description` PT-BR, `openGraph`, `twitter`, `alternates.canonical` (só com `NEXT_PUBLIC_SITE_URL`), `robots`.
- `<html lang="pt-BR">`, um `h1` (o nome do estúdio com a tese), hierarquia `h2` por cena, landmarks (`header`, `main`, `footer`, `nav`).
- JSON-LD `Organization` com `name` e `url` apenas (sem endereço, telefone ou redes que não tenham sido configurados).
- `sitemap.ts` e `robots.ts` condicionados à URL do site.
- Conteúdo textual real no HTML do servidor (a camada plana); a revelada é `aria-hidden`.
- Imagens com `alt` descritivo; decorativas com `alt=""`.

## 10. Estado

Sem store global. Contexto do `MotionProvider` (`reducedMotion`, `pointer`, `breakpoint`, `ready`). Estado de cursor e lente em atributos `data-*` e refs; nada de re-render por movimento.
