# 4PLAIN Digital Playground

Portfólio interativo experimental da 4plain. Conceito **PLAIN SIGHT**: a lente revela valor. PT-BR.
Next.js 16 (App Router), React 19, TypeScript 6, CSS Modules, GSAP (ScrollTrigger sob demanda), Lenis. Sem Three.js. Sem serviços externos, sem analytics, sem formulário.

Documentação: [docs/00-INDEX.md](docs/00-INDEX.md) · regras do projeto: [CLAUDE.md](CLAUDE.md) · relatório final: [docs/27-M9-REPORT.md](docs/27-M9-REPORT.md).

## Estado (2026-11-23)

Site completo em uma página, de M0 a M9 aprovados: Hero (4PLAIN + lente + meio-tom), Manifesto (pin, palavras por rolagem), Works (índice com lente, 4 obras que abrem em círculo), Process (4 etapas + mapa 4×7), Capabilities (peças com física, arrastar), Connection (onda, lente invertida, canais por ambiente). Textura de meio-tom na página toda, navegação com scroll spy e íris.

**Nada foi publicado. Deploy só com pedido explícito.**

## Scripts

| Comando | O quê |
|---|---|
| `npm run dev` | Servidor de desenvolvimento (limite de memória de 3 GB) |
| `npm run build` / `npm start` | Build e servidor de produção |
| `npm run check` | Tipos, lint e testes em sequência (`typecheck`, `lint`, `test` também isolados) |
| `npm run tokens` | Regenera `src/styles/tokens.css` e `src/motion/tokens.generated.ts` a partir de `figma/tokens.figma.json` |
| `npm run check:contact` | Falha se não houver nenhum canal de contato válido (rodar antes de publicar) |

Uma tarefa pesada por vez (dev, build ou QA): a máquina tem 7,2 GB de RAM.

## Contato (configurado em .env.local; falta a URL do site)

Nenhum dado de contato está no código. Copie `.env.example` para `.env.local` e preencha `NEXT_PUBLIC_WHATSAPP_NUMBER` (10 a 15 dígitos), `NEXT_PUBLIC_WHATSAPP_MESSAGE` (opcional), `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_INSTAGRAM_HANDLE` (sem `@`) e `NEXT_PUBLIC_SITE_URL` (canonical, Open Graph, sitemap). Canal sem dado válido não renderiza botão. Com `CI` ou `VERCEL` definidos, o build **falha** se não houver nenhum canal.

## QA (scripts em `scripts/`, evidências em `docs/evidence/`)

Rodam contra um servidor de produção local (`npm run build` e `npx next start -p 3102 -H 127.0.0.1`) usando o Chromium headless já instalado:
`m9-qa.mjs` (SEO técnico, estrutura, overflow nas 4 larguras, axe-core), `m9-perf.mjs` (JS inicial, LCP, CLS, quadros), `manifesto-shots`, `works-shots`, `process-shots`, `capabilities-shots`, `connection-shots` (`EXPECT=none|full`), `nav-motion-shots`, `texture-shots`, `mobile-lens-shots`. `scripts/qa-v3.mjs` é legado da V3 e não vale mais.

## Licenças das fontes

Anton e Poppins: SIL Open Font License 1.1, em `public/licenses/`. Os `.woff2` em `src/fonts/` vêm dos pacotes `@fontsource` com os avisos preservados. GSAP: licença "no charge" (ver `docs/04-DEPENDENCIES-LICENSES.md`).

Em 2026-11-24 o usuário informou WhatsApp, e-mail e Instagram; estão só em `.env.local` (ignorado pelo git, não commitado). **Falta `NEXT_PUBLIC_SITE_URL`** (canonical, Open Graph, sitemap) e repetir as variáveis no painel da hospedagem. O número foi gravado com o código do país (55) na frente.
