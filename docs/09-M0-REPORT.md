# M0: relatório de fundação (2026-11-18)

Status: **concluído, aguardando aprovação para M1.** Nada publicado. Nenhum outro projeto foi alterado.

## 1. Verificações antes de criar

| Item | Resultado |
|---|---|
| Pasta | Continha só `CLAUDE.md` e `docs/` deste projeto. Nada a preservar além disso |
| Ambiente | Node 24.22.1, npm 11.19.1, Windows 11, 7,2 GB de RAM (0,8 a 0,9 GB livres no início) |
| Git | A pasta não é repositório. Não executei `git init` (não pedido) |
| Dependências | Só as aprovadas em `docs/04-DEPENDENCIES-LICENSES.md` |
| Compatibilidade | **TS 6.0.3 × Next 16.4.6 confirmado** (tsc e `next build` limpos). `typescript-eslint` interno do `eslint-config-next` aceitou o TS 6 |

## 2. Instalado (421 pacotes, 60 s)

Produção: `next 16.4.6`, `react`/`react-dom 19.3.1`, `gsap 3.15.1`, `@gsap/react 2.1.2`, `lenis 1.3.27`.
Desenvolvimento: `typescript 6.0.3`, `@types/node 24`, `@types/react`, `@types/react-dom`, `eslint 9.39.5`, `eslint-config-next 16.4.6`, `vitest 5.1.0`, `jsdom 31.0.1`, `@testing-library/react`, `@testing-library/dom`, `@testing-library/jest-dom`.

Fora do que estava previsto no plano, **deliberadamente não instalados** agora: `@playwright/test` e `@axe-core/playwright` (entram em M1, quando houver o que capturar, e sem baixar Chromium), `prettier`, `sharp` (o Next o traz como opcional), `@fontsource/*` (copiei só os `.woff2` e as licenças dos pacotes que já existiam em `figma-page1`, sem alterá-lo).

Sem Three.js, R3F, libs de física, `motion` ou qualquer outra lib de animação.

## 3. Resultados

| Verificação | Resultado |
|---|---|
| `tsc --noEmit` (TS 6.0.3, `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`) | limpo |
| `eslint .` (config do Next 16) | limpo |
| Vitest | 5 arquivos, **30 testes** passando (contato, conteúdo, contraste dos tokens por modo, breakpoints, `RevealScope`) |
| `next build` Turbopack | ok, 13 s, **pico ≈ +972 MB** de memória em processos node |
| `next build --webpack` | ok, 31 s, **pico ≈ +652 MB** |
| `next dev` | pronto em 0,8 s, primeira resposta 2,5 s, ≈ 545 MB (processos node) |
| Página inicial | Renderiza. Fontes locais carregadas (Anton 400, Poppins 400/500/600), `lang="pt-BR"`, sem overflow horizontal, sem erros de console em produção, Lenis ativo, sem aviso de hidratação |
| Sem JavaScript | O HTML do servidor já traz `h1`, tese, assinatura, dica e navegação; nenhum conteúdo depende de JS ou fica oculto por CSS |
| JS da home | **≈ 222 KB gzip** (ver §5) |

Decisão provisória de build: **Turbopack é o padrão** (3× mais rápido); `npm run build:webpack` fica como alternativa quando a RAM livre estiver abaixo de ~1 GB (usa ~33% menos).

## 4. O que foi criado

```
src/app            layout (pt-BR, fontes, MotionProvider, skip link), page, error, global-error, not-found
src/features/lens  RevealScope (server, duas camadas), types, módulo CSS
src/features/nav   SiteNav
src/features/scenes/entrance   casca semântica do Hero (conteúdo real, sem a composição de M1)
src/features/{cursor,preloader,scenes/*}   pastas reservadas
src/motion         MotionProvider (Lenis + gsap.ticker + matchMedia), contexto, media, tokens.generated.ts
src/data           tipos, site, content.pt-br (cada texto com `source`), contact (env, sem valores padrão)
src/styles         tokens.css (GERADO), reset, typography, modes, focus, motion
src/fonts          woff2 de Anton e Poppins
public/licenses    OFL-Anton.txt e OFL-Poppins.txt (copyright preservado)
figma/             tokens.figma.json, sync-manifest.json (inclui os fingerprints protegidos)
scripts/           sync-tokens.mjs
tests/             unit, integration, e2e (vazio até M1)
```

`MotionProvider`: um Lenis ligado ao `gsap.ticker` (único RAF), `matchMedia` para reduced motion e pointer, Lenis só se movimento permitido, falha do Lenis cai em rolagem nativa, cleanup completo. Ainda não adiciona `lens-on` (a camada revelada continua oculta até M1).

## 5. Fatos novos e ajustes ao plano

1. **Orçamento de JS.** O plano dizia “≤ 170 KB gzip”. Medido: Next + React sozinhos já passam de ~170 KB (react-dom 73 KB, runtime do Next ~85 KB). As libs de motion (GSAP + ScrollTrigger + Lenis) somam **≈ 50 KB gzip**. Novo orçamento proposto: **total ≤ 260 KB gzip na home**, e a *parte da aplicação + libs* ≤ 90 KB acima do baseline do framework. Atualizei `05-QUALITY.md`.
2. **ESLint 9.39.5 aparece como “deprecated / no longer supported”** no npm. Não quebrou nada. Proponho migrar para ESLint 10 em M8 (o `eslint-config-next` aceita `>=9`; testar antes).
3. **`vitest` 5 usa Vite 8**: a opção `esbuild` não existe mais; a config é `vitest.config.mts` e o JSX funciona sem opção extra.
4. **`allowedDevOrigins: ['127.0.0.1']`** em `next.config.ts`; sem isso o HMR falha ao abrir pelo IP.
5. **`next dev` gera `AGENTS.md`** (bloco de regras do próprio Next, que manda consultar `node_modules/next/dist/docs/`). Mantive: é gerado e re-criado pelo dev server. Nossas regras continuam em `CLAUDE.md`.
6. **Playwright**: ainda sem navegador. Plano de M1: instalar `@playwright/test` e usar `executablePath` do headless shell 1243 já existente, sem baixar nada.

## 6. Não verificado

Build em máquina com 60 Hz e sem folga de RAM; `next dev` com HMR depois do ajuste de origem; hidratação com `RevealScope` (só testado em jsdom); Safari/Firefox/Android.
