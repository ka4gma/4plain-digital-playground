# Plano de implementação incremental, riscos e decisões

**Nenhuma etapa começa sem aprovação explícita. Deploy proibido sem autorização específica.**

## 1. Plano por etapas (cada uma com gate visual)

| Etapa | Entrega | Gate |
|---|---|---|
| **M0 Fundação** (concluído em 2026-11-18, ver 09-M0-REPORT.md) | `package.json` e instalação (após autorização), `tsconfig` estrito, ESLint, Prettier, Vitest, Playwright (config), tokens gerados do Figma, fontes locais, layout `pt-BR`, `MotionProvider` + Lenis + ticker, `RevealScope` vazio, `error/not-found`. Medir RSS de dev e build, Turbopack × webpack | `tsc`, lint, unit e build limpos; RAM registrada; **TS 6 × Next 16 confirmado** |
| **M1 Lente + Hero** | Motor (spring, clip, governador), `LensController`, Hero da alternativa aprovada (desktop e mobile), cursor, fallback sem JS, reduced motion | Spike de quadros repetido no app com throttle 4×; capturas 390/768/1024/1440 vs Figma; **aprovação visual** |
| **M2 Preloader + transições** | Preloader com progresso real, íris, `TransitionLayer`, `openProject` | Sequência igual ao storyboard G1; reduced motion |
| **M3 Manifesto** | Pin, palavras por scrub, progresso, lupa de leitura antecipada | Estados 0/55/100% contra Figma; contraste |
| **M4 Works** | Índice com lente, 4 composições, abertura em círculo, assets otimizados | Composições vs Figma; origem das imagens confirmada |
| **M5 Process** | 4 etapas, subetapas, motivo de fidelidade, mapa 4×7 | Conteúdo confirmado |
| **M6 Capabilities** | Spike: física em DOM com molas × lib leve; lista semântica; arraste por toque | Decisão registrada; 60 fps no mobile alvo |
| **M7 Connection** | Onda, inversão, CTAs por `getContactChannels`, rodapé | Sem canal = sem botão quebrado; build de produção falha sem contato |
| **M8 Refino e motion** | Matriz de movimento linha a linha, cursor completo, navegação, governador calibrado | Matriz validada; `motion-reviewer` |
| **M9 QA, SEO, entrega** | Axe, perf, SEO, documentação, biblioteca atualizada, relatório | Todos os itens B do checklist; **deploy só com pedido explícito** |

Cada etapa: implementar → build/tipos/unit → captura nas 4 larguras → comparação com Figma → relatório (feito, verificado, não verificado, pendente).

## 2. Riscos e alternativas

| Risco | Prob. | Impacto | Mitigação e alternativa |
|---|---|---|---|
| RAM baixa trava build/dev/e2e | Alta | Alto | Seção 8 de 05-QUALITY; medir em M0; alternativa: build em CI externo (exige autorização) |
| Custo do `clip-path` em área grande e em WebKit | Média | Alto | Fade de “abrir”; governador; **plano B canvas** (02-LENS §6) |
| TS 6 × Next 16 não validado | Média | Médio | Validar em M0; alternativa: TS 5.9.x |
| ESLint 9 × 10, typescript-eslint | Baixa | Baixo | Fixar 9 |
| Playwright × navegador instalado | Alta | Baixo | `executablePath` ou instalar Chromium com autorização |
| Lenis + pin + barras do iOS | Média | Médio | `ignoreMobileResize`, `svh/dvh`, pin só no Manifesto; alternativa: rolagem nativa no mobile |
| Hidratação com camada duplicada | Média | Médio | `RevealScope` único; teste de integração; sem `Math.random` |
| Duplicação de conteúdo para leitor de tela | Baixa | Alto | `aria-hidden` + `inert` |
| Física de Capabilities | Média | Médio | Spike em M6; alternativa: molas em DOM sem colisão real |
| Licença do GSAP muda | Baixa | Médio | Registrar data; reler a cada release; alternativa: Motion (MIT) nas partes simples |
| Direitos de imagem dos mocks | Média | Alto | Não publicar sem origem; substituir por composições gráficas |
| Foto pessoal ainda presente em outros quadros do Figma | Alta | Médio | Ver §3 |
| Vercel Hobby × uso comercial | Média | Médio | Decidir antes do deploy |
| Escopo de conteúdo (copy, canais) incompleto | Alta | Médio | `source` em cada texto; build falha em produção sem contato |

## 3. Pontos em aberto no Figma (não alterei)

- A **fotografia pessoal** ainda aparece nos quadros originais do Hero (v1, mantidos para histórico) e no objeto de **Process** (níveis 3 e 4 do motivo, e nos quadros mobile). Como o ajuste pedido era só do Hero e não devia tocar outras seções, deixei assim. **Recomendo trocar o retrato do Process por um bloco da arte aprovada** na mesma rodada de aprovação.
- Os quadros v1 do Hero (C · Desktop) e o protótipo `PS/Lens Hero` (E) usam a foto. Depois da escolha A ou B, regenero o protótipo.

## 4. Decisões pendentes (usuário)

1. ~~Hero: A ou B~~ **Resolvido: A, versão v2** (docs/08-HERO-A-V2.md). Falta aprovar a composição v2. A ideia orbital de B não entra no hero.
2. ~~“Sete fases do Método Eixo”~~ **Resolvido (2026-11-23): 7 fases do método da 4plain.** (original:): assumi o método de 7 fases da 4plain (Descoberta → Entrega). Método Eixo, o infoproduto, tem 4 pilares. Confirmar.
3. ~~Identidade fictícia do Personal Trainer~~ **Resolvido (2026-11-21): “Caio Brandão” fica, marcado como mock.**
4. **Canais de contato**: número e mensagem do WhatsApp, e-mail, e se o Instagram do estúdio é o `@kau_dsg`.
5. **Instalar dependências** (M0) e **baixar o Chromium do Playwright** (~150 MB).
6. **Vercel**: plano e uso comercial.
7. **Física de Capabilities**: DOM com molas ou lib leve (decide em M6 com spike).
8. ~~Imagens~~ **Resolvido (2026-11-21): arte própria/placeholders.** Nenhuma foto de origem não verificada entra no código; trocar por imagens com origem em `assets-src/SOURCES.md` antes de publicar.
