# Sistema de motion

Base: matriz e linguagem aprovadas no Figma (seção H). Aqui, a arquitetura de código.

## 1. Princípios

1. **Um RAF.** O `gsap.ticker` é o único relógio. Lenis, ScrollTrigger e o motor da lente se penduram nele.
2. **Um listener por tipo.** `pointermove` (passivo), um `ResizeObserver`, os eventos de scroll do Lenis, um `matchMedia` por query. Nada de listeners por componente.
3. **Tudo com ciclo de vida.** Todo tween, ScrollTrigger e listener nasce dentro de um `gsap.context`/`gsap.matchMedia` e é revertido no desmonte.
4. **CSS primeiro.** O estado inicial e o fallback são CSS. JS só orquestra.
5. **Só `transform`, `opacity`, `clip-path` (e `filter` pontual).** Fundo de seção, layout e `letter-spacing` nunca animam.

## 2. `MotionProvider` (client, um por app)

```ts
// src/motion/motion-context.ts
export type Breakpoint = 'mobile' | 'tablet' | 'desktop' | 'wide';
export interface MotionContextValue {
  readonly ready: boolean;                 // fontes carregadas e Lenis criado
  readonly reducedMotion: boolean;
  readonly pointer: 'fine' | 'coarse';
  readonly breakpoint: Breakpoint;
  readonly lenis: import('lenis').default | null;   // null em reduced motion
  scrollTo(target: string | HTMLElement | number, opts?: { duration?: number; immediate?: boolean }): void;
  onTick(cb: (time: number, deltaMs: number) => void): () => void;  // pendura no gsap.ticker
}
```

Responsabilidades, na ordem de montagem (uma vez):
1. `ScrollTrigger` **não** é registrado no boot. Ele mantém um `requestAnimationFrame` próprio (`_rafBugFix`) enquanto está ativo, mesmo sem gatilhos, o que duplicaria o RAF (medido em M1: 2 cadeias a 60/s). A primeira cena que precisar chama `useMotion().loadScrollTrigger()` (import dinâmico, registro único, ligação ao Lenis). O Hero não usa; o pacote inicial caiu de 227,8 para 211,6 KB gzip.
2. Esperar `document.fonts.ready`.
3. Ler `matchMedia('(prefers-reduced-motion: reduce)')`, `(pointer: coarse)` e os breakpoints, e assiná-los (reagem a mudanças).
4. Se movimento permitido: criar `Lenis({ autoRaf: false, lerp, smoothWheel: true })`. Se não: não criar (rolagem nativa).
5. `gsap.ticker.add((t) => lenis.raf(t * 1000))`; `gsap.ticker.lagSmoothing(0)`; `lenis.on('scroll', ScrollTrigger.update)` (feito por `loadScrollTrigger()` quando houver gatilhos).
6. `ScrollTrigger.config({ ignoreMobileResize: true })`; um único `ScrollTrigger.refresh()` após fontes e imagens críticas.
7. Marcar `html.motion-ready` (e, se couber, `html.lens-on`).
8. No desmonte (ou HMR): `lenis.destroy()`, `gsap.ticker.remove`, `ScrollTrigger.killAll()`, remover classes. Idempotente.

Falhas: se Lenis lançar erro na criação, loga e segue em rolagem nativa; `ready` continua verdadeiro.

## 3. Gerenciamento de timelines

```ts
// src/motion/useSceneTimeline.ts
export interface SceneContext {
  gsap: typeof import('gsap').gsap;
  mm: gsap.MatchMedia;                // desktop, mobile, reduce
  root: HTMLElement;                  // escopo; seletores só dentro dele
  q: (sel: string) => HTMLElement[];
  contextSafe: <F extends (...a: any[]) => any>(fn: F) => F;
}
export function useSceneTimeline(
  ref: React.RefObject<HTMLElement>,
  build: (ctx: SceneContext) => void,
  deps?: React.DependencyList,
): void;
```

- Implementado com `useGSAP({ scope: ref, dependencies: deps, revertOnUpdate: true })`.
- `build` registra três ramos com `ctx.mm.add({ desktop: '(min-width:1024px)', mobile: '(max-width:1023px)', reduce: '(prefers-reduced-motion: reduce)' }, …)`. Cada ramo cria o que precisa e o `matchMedia` reverte sozinho ao trocar de ramo.
- Handlers de evento criados dentro de `build` passam por `contextSafe` (limpos no revert).
- Cada ScrollTrigger recebe um `id` determinístico (`manifesto-pin`) para depuração e teste.
- Proibido: `gsap.to` solto fora de contexto, `setTimeout` para sincronizar, `addEventListener` sem `contextSafe`.

## 4. Lenis + ScrollTrigger

| Assunto | Decisão |
|---|---|
| Relógio | `autoRaf: false` e `gsap.ticker` |
| Sincronia | `lenis.on('scroll', ScrollTrigger.update)` |
| Âncoras do menu | `scrollTo` do provider (`lenis.scrollTo` ou nativo), sempre com destino de foco acessível |
| Pin | só no Manifesto (`pin: true`, `scrub`). Process usa `position: sticky` (CSS) |
| Mobile | sem scroll-jacking; `100svh/dvh`; `ignoreMobileResize` |
| Parar/continuar | `lenis.stop()/start()` durante transições de cena e menu aberto |
| Reduced motion | Lenis não existe; ScrollTrigger só para estados estáticos (sem scrub) |

## 5. Animações independentes × sincronizadas

| Tipo | Gatilho | Exemplos | Mecanismo |
|---|---|---|---|
| Sincronizadas com a rolagem | scrub | Palavras do Manifesto, linha de progresso, onda → Connection | `ScrollTrigger` com `scrub`, easing linear |
| Disparadas pela rolagem | `once` | Cascata do Process, queda dos chips | `ScrollTrigger` `onEnter`, timeline normal |
| Independentes | ponteiro/dedo | Lente, letras de 4PLAIN, ímã, cursor | motor próprio no ticker (molas), sem timeline |
| Independentes | tempo | Preloader, íris de abertura, transições de obra | timeline GSAP com easing do sistema |
| CSS puro | hover/foco | Linhas de Works, NavLink | `transition` com os tokens de motion |

## 6. Transições entre cenas

Implementadas em `src/motion/transitions/` como funções que **retornam uma timeline** e recebem o contexto da cena:

- `iris.ts`: círculo lime que cresce, cobre e abre em furo. Usa um elemento fixo `TransitionLayer` com `clip-path`. Parâmetros: origem, raio final, sentido.
- `wave.ts`: path morph (CSS `d: path()` ou GSAP) da onda até cobrir; usado uma vez (Capabilities → Connection).
- `openProject.ts`: clip-path circular a partir do ponto do clique; foco vai para o título da obra.
- Durante qualquer transição: `lenis.stop()`, foco preservado, e `aria-busy` no contêiner. Reduced motion: crossfade de 200 ms.
- Navegação por âncora: a íris **só** roda se o destino estiver a mais de uma viewport; caso contrário, rolagem suave comum.

## 6.1 Preloader

Progresso **real** (fontes + imagens críticas via `Promise.all` com limite de 4 s). Estado em CSS desde o primeiro quadro, JS só sincroniza (lição registrada na biblioteca: scripts `defer` esperam stylesheets). Failsafe: após o limite, a página abre no estado plano.

## 7. Breakpoints

| Nome | Faixa | Layout | Lente | Rolagem |
|---|---|---|---|---|
| mobile | ≤ 767 | 4 colunas, margem 20 | lupa no dedo | Lenis desligado se `pointer: coarse` em dispositivos fracos [R, a medir]; sem pin |
| tablet | 768–1023 | layout desktop simplificado | lupa no dedo | Lenis, sem pin |
| desktop | 1024–1439 | 6 colunas, margem 64 | ponteiro | Lenis, pin no Manifesto |
| wide | ≥ 1440 | idem, contenção em 1440 de conteúdo | ponteiro | idem |

Troca de breakpoint em tempo de execução (rotação, redimensionar): `matchMedia` reverte e recria os ramos; um único `ScrollTrigger.refresh()`.

## 8. Cleanup e teste

- Teste de integração: montar e desmontar uma cena 20× e verificar `ScrollTrigger.getAll().length === 0` e `gsap.ticker` sem callbacks da cena.
- Teste E2E: navegar e voltar sem acúmulo de listeners (contagem via `getEventListeners` no CDP).
- Verificação de RAF: asserção de que só `gsap.ticker` agenda `requestAnimationFrame` (patch de teste que conta chamadas por origem).
