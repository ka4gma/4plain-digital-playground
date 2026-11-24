# Dependências, compatibilidade e licenças

Verificado em 2026-11-17. **Nada foi instalado no projeto.** A compatibilidade foi avaliada com metadados do npm e com uma resolução de árvore descartável em pasta temporária (`npm install --package-lock-only --ignore-scripts`, sem baixar pacotes).

## 1. Resolução de compatibilidade [F]

Conjunto testado: next 16.4.6 · react/react-dom 19.3.1 · typescript 6.0.3 · gsap 3.15.1 · @gsap/react 2.1.2 · lenis 1.3.27 · @types/node 24 · @types/react 19.3.0 · @types/react-dom 19.3.0 · eslint 9 · eslint-config-next 16.4.6 · typescript-eslint 8.73.0 · vitest 5.1.0 · jsdom 31.0.1 · @testing-library/react 16.3.3 · @testing-library/jest-dom 7.0.1 · @playwright/test 1.65.1 · @axe-core/playwright 4.14.0 · prettier 3.10.1.

Resultado: resolveu sem conflito de peers (`ERESOLVE` ausente).

| Ponto | Fato | Decisão |
|---|---|---|
| TypeScript | typescript-eslint 8.73 exige `typescript >=4.8.4 <6.1.0`. `latest` é 7.0.2 | **TS 6.0.3** (✔ com typescript-eslint). TS 7 fica fora |
| Next × TS 6 | eslint-config-next pede `typescript >=3.3.1`; Next exige React `^19` e Node ≥ 20.9 | ✔ no papel. **Validar em M0 com `tsc --noEmit` e `next build`** [H] |
| ESLint | eslint-config-next pede `>=9`; latest é 10.15 | **ESLint 9** (menor risco; 10 é aceito por typescript-eslint, não testado com o config do Next) |
| @testing-library/react | exige `@testing-library/dom ^10` como peer | adicionar `@testing-library/dom` explicitamente |
| Vitest 5 | `vite ^6.4 \|\| ^7 \|\| ^8`, `@types/node ^22 \|\| >=24` | usar `@types/node` 24 (casa com Node 24.22.1) |
| Playwright | pacote 1.65.1 espera o Chromium build 1254; **na máquina há 1181 e 1243** (e o pacote 1.65.0 do projeto fisio falhou ao abrir) [F] | rodar `npx playwright install chromium` (download ~150 MB, pedir autorização) **ou** fixar `executablePath` para o headless shell já instalado (funcionou no spike) |
| React 19.3.1 e R3F | R3F 9.8.2 aceita `react >=19 <19.4` | irrelevante agora (R3F adiado) |

## 2. Dependências necessárias

**Produção (6):** `next`, `react`, `react-dom`, `gsap`, `@gsap/react`, `lenis`.

**Desenvolvimento:** `typescript@6`, `@types/node@24`, `@types/react`, `@types/react-dom`, `eslint@9`, `eslint-config-next`, `typescript-eslint`, `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/dom`, `@testing-library/jest-dom`, `@playwright/test`, `@axe-core/playwright`, `prettier`, `sharp` (pipeline de assets; o Next já a usa em runtime quando disponível).

**Fontes:** `@fontsource/anton` e `@fontsource/poppins` só para copiar os `.woff2` (podem ser removidas depois da cópia).

**Não necessárias agora:** three, @react-three/fiber, drei, matter-js (decisão em M6), framer-motion/motion, Tailwind, zod, qualquer lib de UI, lighthouse (rodar por `npx` no QA, tratado como experimento).

## 3. Licenças

| Item | Versão | Licença | Situação |
|---|---|---|---|
| next, react, react-dom, lenis | 16.4.6, 19.3.1, 1.3.27 | MIT | ✔ |
| typescript | 6.0.3 | Apache-2.0 | ✔ |
| **gsap** (inclui ScrollTrigger) | 3.15.1 | “Standard ‘no charge’ license” (gsap.com/standard-license) | **Leitura da página em 2026-11-17:** uso comercial gratuito; plugins incluídos (SplitText e MorphSVG nomeados; ScrollTrigger entra como ferramenta GSAP, sem nome explícito); proibido usar em ferramentas de animação visual sem código que concorram com o construtor do Webflow, fazer engenharia reversa, remover avisos; o Webflow pode atualizar os termos. **Este projeto é um site, não um construtor: dentro da licença.** Registrar a data e reler em cada release |
| **@gsap/react** | 2.1.2 | “See license at gsap.com/standard-license” | Mesma licença |
| **Anton** (fonte) | — | SIL OFL 1.1 · “Copyright 2020 The Anton Project Authors” | Auto-hospedagem permitida. Manter o aviso de copyright e o texto da licença junto das cópias distribuídas (`public/licenses/OFL-Anton.txt`). Não vender a fonte isolada. Sem Reserved Font Name declarado |
| **Poppins** (fonte) | — | SIL OFL 1.1 · “Copyright 2020 The Poppins Project Authors” | Idem (`OFL-Poppins.txt`) |
| @fontsource/anton, @fontsource/poppins | 5.3.0 | OFL-1.1 | ✔ (fonte das cópias) |
| eslint, eslint-config-next, typescript-eslint, prettier, vitest, jsdom, Testing Library | — | MIT | ✔ (só dev) |
| @playwright/test | 1.65.1 | Apache-2.0 | ✔ (só dev) |
| @axe-core/playwright | 4.14.0 | **MPL-2.0** | ✔ em devDependency: copyleft de arquivo, não entra no bundle publicado |
| sharp | 0.35.5 | Apache-2.0 | ✔. Os binários trazem libvips (LGPL, ligação dinâmica) [H, conhecimento geral, não verificado] |
| **potrace** (npm, uso único para vetorizar o logotipo) | 2.1.8 | **GPL-2.0** | Ferramenta de build de uso único; o SVG gerado é o logotipo da própria marca. Não entra em dependências do projeto. Alternativa: vetorizar no próprio Figma/Illustrator |

Imagens: autoria própria das composições; **origem das fotos dentro dos mocks (Bicho de Casa e Personal Trainer) não verificada**. Não publicar essas imagens em produção antes de confirmar direitos. A foto pessoal do titular não entra mais no Hero.

## 4. Hospedagem

A conta Vercel é Hobby. Pelo conhecimento geral, o plano Hobby é para uso pessoal e não comercial [H, não conferi os termos atuais]. Um site de estúdio pode contar como comercial. Decidir antes de qualquer deploy. Deploy continua proibido sem autorização.
