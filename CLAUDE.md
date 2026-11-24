# Contexto do projeto — 4PLAIN Digital Playground

Regras gerais, fluxo e uso da biblioteca: `C:\Users\shadow\.claude\CLAUDE.md` (global).

## Projeto
Portfólio interativo experimental da 4plain (estúdio criativo e tecnológico). Conceito **PLAIN SIGHT**: a lente revela valor. PT-BR.
Stack: Next.js 16 (App Router), React 19, TypeScript 6, CSS Modules, GSAP + ScrollTrigger + `@gsap/react`, Lenis. Sem Three.js/R3F.

## Fontes de verdade
- Visual: Figma `aUAXsTdOmQ82XpDjuRX77t`, página **Digital Playground** (`210:112`). Nunca alterar `1:2`, `17:2`, `17:3`, Page 2 nem as coleções Primitives/Color/Spacing & Radius.
- Arquitetura e decisões: `docs/` (comece por `docs/00-INDEX.md`).
- Notas no Vault: `C:\Users\shadow\OneDrive\Área de Trabalho\CEREBELEO\CELEBERO\designer zika\90 - Projetos\4plain Digital Playground\`.

## Regras específicas
- Uma etapa por vez, com aprovação visual. **Deploy proibido sem autorização explícita.** Não conectar serviços pagos sem autorização.
- Não instalar dependências fora do que está em `docs/04-DEPENDENCIES-LICENSES.md`.
- Lente: DOM + `clip-path` aplicado por JS, um RAF (`gsap.ticker`), camada revelada `aria-hidden` + `inert`, sem conteúdo exclusivo na lente. Posição da lente nunca em custom property.
- Só `transform`, `opacity`, `clip-path` (e `filter` pontual) animam. Respeitar `prefers-reduced-motion` e o fallback sem JS.
- Contato: nenhum dado inventado; tudo por variáveis de ambiente (`docs/01-ARCHITECTURE.md` §7).
- RAM limitada (7,2 GB): uma tarefa pesada por vez (dev, build ou e2e).
- Cada texto com `source` (`figma`, `usuário`, `proposta`). Copy de `proposta` precisa de aprovação.
