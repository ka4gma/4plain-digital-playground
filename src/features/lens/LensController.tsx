'use client';

import { useEffect, useRef } from 'react';
import { LensCursor } from '@/features/cursor/LensCursor';
import { layoutTokens, motionTokens } from '@/motion/tokens.generated';
import { useMotion } from '@/motion/motion-context';
import { letterRide } from '@/lib/wave';
import { atRest, stepSpring, type Spring } from './engine/spring';
import { createGovernor, percentile, tierFlags, type Tier } from './engine/governor';
import { coverRadius, ellipseHitsRect, lensClip, squashFactors } from './engine/clip';
import { supportsLens } from './engine/support';
import { emitLens, type LensFrame } from './lens-bus';

const MAGNIFY = 1.05;
const VMAX = 2400;
const HOLD_OPEN_MS = 450;
const TOUCH_SHOW_MS = 80;
const SWEEP_START_MS = 1200;
/** No toque a lupa passeia sozinha por este tempo, só na primeira vez que a cena entra na tela (demonstração); depois some até o dedo chamar. */
const SWEEP_MS = 7000;

export interface LensStats {
  frames: number;
  tickMsAvg: number;
  tickMsP95: number;
  tickMsMax: number;
  frameMsAvg: number;
  frameMsP95: number;
  frameMsMax: number;
  tier: Tier;
  layers: number;
}

/** Liga o motor da lente ao DOM do Hero. Um RAF só (gsap.ticker via MotionProvider); nada de estado React por quadro. */
export function LensController({ scene }: { scene: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const focusRef = useRef<HTMLDivElement>(null);
  const motion = useMotion();
  const motionRef = useRef(motion);
  useEffect(() => {
    motionRef.current = motion;
  });
  const { ready, reducedMotion } = motion;

  useEffect(() => {
    if (!ready) return;
    const overlay = rootRef.current;
    const ring = ringRef.current;
    const dot = dotRef.current;
    const focusRing = focusRef.current;
    const root = overlay?.closest<HTMLElement>(`[data-reveal-scope="${scene}"]`);
    const revealed = root?.querySelector<HTMLElement>('[data-lens-layer="revealed"]');
    if (!overlay || !ring || !dot || !focusRing || !root || !revealed) return;
    if (!supportsLens()) return;

    const html = document.documentElement;
    const params = new URLSearchParams(window.location.search);
    const capture = params.get('capture');
    const debug = params.has('debug') || capture !== null;
    const magOn = params.get('mag') !== '0';
    const govOn = params.get('gov') !== '0';
    const parOn = params.get('par') !== '0';
    const extraLayers = Math.max(1, Math.min(6, Number(params.get('layers') ?? '1') || 1));

    const layers: HTMLElement[] = [revealed];
    for (let i = 1; i < extraLayers; i += 1) {
      const clone = revealed.cloneNode(true) as HTMLElement;
      root.insertBefore(clone, overlay);
      layers.push(clone);
    }

    html.classList.add('lens-on');
    const spring = motionTokens.spring.lens;
    const springOpen = motionTokens.spring.lensOpen;
    const springClose = motionTokens.spring.lensClose;
    const PARALLAX_X = 0.04;
    const PARALLAX_Y = 0.03;
    const L = layoutTokens;
    const coarseMq = window.matchMedia('(pointer: coarse)');
    const governor = createGovernor();

    // ---- geometria da camada (cache + correção de rolagem)
    let W = root.clientWidth;
    let H = root.clientHeight;
    let box = root.getBoundingClientRect();
    let scrollX0 = window.scrollX;
    let scrollY0 = window.scrollY;
    // Links da navegação (camada plana): retângulos em coordenadas locais, para o teste lente × link.
    interface NavLink {
      el: HTMLElement;
      l: number;
      t: number;
      r: number;
      b: number;
      over: boolean;
    }
    const navLinks: NavLink[] = Array.from(root.querySelectorAll<HTMLElement>('[data-lens-layer="plain"] [data-nav-link]')).map((el) => ({ el, l: 0, t: 0, r: 0, b: 0, over: false }));
    let refreshLinks = () => undefined as void;
    let navClearR = Number.POSITIVE_INFINITY;
    const touchRest = () => Math.min(L['lens-rest-m'] / 2, navClearR);
    const refreshBox = () => {
      W = root.clientWidth;
      H = root.clientHeight;
      box = root.getBoundingClientRect();
      scrollX0 = window.scrollX;
      scrollY0 = window.scrollY;
      refreshLinks();
    };
    const local = (cx: number, cy: number) => ({ x: cx - (box.left - (window.scrollX - scrollX0)), y: cy - (box.top - (window.scrollY - scrollY0)) });
    refreshLinks = () => {
      for (const k of navLinks) {
        const r = k.el.getBoundingClientRect();
        const a = local(r.left, r.top);
        k.l = a.x;
        k.t = a.y;
        k.r = a.x + r.width;
        k.b = a.y + r.height;
      }
      // Tablet: com os 4 links visíveis, a lupa não passa da folga entre o centro de um link e o vizinho.
      const vis = navLinks.filter((k) => k.r > k.l).sort((a, b) => a.l - b.l);
      navClearR = Number.POSITIVE_INFINITY;
      vis.forEach((k, i) => {
        const c = (k.l + k.r) / 2;
        const prev = vis[i - 1];
        const next = vis[i + 1];
        if (prev) navClearR = Math.min(navClearR, c - prev.r);
        if (next) navClearR = Math.min(navClearR, next.l - c);
      });
      if (Number.isFinite(navClearR)) navClearR -= 2;
    };
    /** Interseção real elipse × retângulo (mesma geometria do recorte), com histerese de 6 % nas bordas. */
    const updateLinks = (x: number, y: number, rx: number, ry: number, active: boolean) => {
      for (const k of navLinks) {
        const next = active && ellipseHitsRect(x, y, rx, ry, k, k.over ? 1.06 : 1);
        if (next !== k.over) {
          k.over = next;
          k.el.dataset.lensOver = String(next);
        }
      }
    };
    let lastT = '';
    // Cópias dos links na camada revelada: contra-escala/translação para que o texto invertido coincida
    // pixel a pixel com o texto lime da camada plana na borda do recorte (a camada revelada é ampliada em 5 %).
    const copies = layers.map((l) => Array.from(l.querySelectorAll<HTMLElement>('[data-nav-copy]')));
    const copyFixed: boolean[] = navLinks.map(() => false);
    const alignCopies = (x: number, y: number, rx: number, ry: number, S: number, active: boolean) => {
      navLinks.forEach((k, i) => {
        const near = active && S !== 1 && k.r > k.l && ellipseHitsRect(x, y, rx * 1.2 + 24, ry * 1.2 + 24, k);
        if (!near && !copyFixed[i]) return;
        let t = '';
        if (near) {
          const f = 1 / S - 1;
          t = `translate(${(((k.l + k.r) / 2 - x) * f).toFixed(2)}px, ${(((k.t + k.b) / 2 - y) * f).toFixed(2)}px) scale(${(1 / S).toFixed(4)})`;
        }
        copyFixed[i] = near;
        for (const list of copies) {
          const el = list[i];
          if (el) el.style.transform = t;
        }
      });
    };
    const fields = layers.flatMap((l) => Array.from(l.querySelectorAll<SVGElement>('[data-wave-field]')));

    // ---- estado
    const px = { x: 0, y: 0 };
    const sx: Spring = { x: 0, v: 0 };
    const sy: Spring = { x: 0, v: 0 };
    const sr: Spring = { x: 0, v: 0 };
    const target = { x: 0, y: 0, r: 0 };
    // `hide`: o ponteiro está sobre um controle marcado com data-lens-hide (botões e links de contato): a lente some para ele ficar legível
    const mouse = { inside: false, pressed: false, hoverTarget: false, hoverLink: false, hide: false };
    const touch = { active: false, shown: false, open: false, id: -1 };
    let kbEl: Element | null = null;
    let escaped = false;
    let visible = true;
    let running = false;
    let removeTick: (() => void) | null = null;
    let showTimer = 0;
    let holdTimer = 0;
    let sweepAt = performance.now() + SWEEP_START_MS;
    let sweepUntil = sweepAt + SWEEP_MS;
    let sweepArmed = true; // a demonstração roda uma vez por cena, na primeira vez que ela entra na tela
    let phase = 0;
    let lastPhase = Number.NaN;
    let lastKind: 'mouse' | 'touch' | 'none' = 'none';
    let disposed = false;
    const phaseFixed = capture !== null ? Number(params.get('phase') ?? '0') : null;

    // ---- letras sobre a onda
    const letters = Array.from(revealed.querySelectorAll<HTMLElement>('[data-wave-letter]'));
    const word = revealed.querySelector<HTMLElement>('[data-wave-word]');
    let centers: number[] = [];
    let fontPx = 1;
    let wordPx = 1;
    const measureLetters = () => {
      if (!word) return;
      const wordRect = word.getBoundingClientRect();
      wordPx = Math.max(1, word.offsetWidth);
      fontPx = parseFloat(getComputedStyle(word).fontSize) || 1;
      centers = letters.map((el) => {
        const r = el.getBoundingClientRect();
        return (r.left + r.width / 2 - wordRect.left) / (wordRect.width || 1);
      });
      lastPhase = Number.NaN;
    };
    const applyLetters = (p: number) => {
      if (!letters.length || Math.abs(p - lastPhase) < 0.002) return;
      lastPhase = p;
      const rides = letterRide({ centers, phase: p, fontPx, widthPx: wordPx });
      for (const l of layers) {
        const ls = l === revealed ? letters : Array.from(l.querySelectorAll<HTMLElement>('[data-wave-letter]'));
        ls.forEach((el, i) => {
          const ride = rides[i];
          if (!ride) return;
          el.style.setProperty('--dy', ride.dyEm.toFixed(4));
          el.style.setProperty('--rot', ride.rotDeg.toFixed(3));
        });
      }
    };

    // ---- estatísticas (só com ?debug ou ?capture)
    const tickMs: number[] = [];
    const frameMs: number[] = [];
    const avg = (a: number[]) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0);
    const stats = (): LensStats => ({
      frames: frameMs.length,
      tickMsAvg: avg(tickMs),
      tickMsP95: percentile(tickMs, 0.95),
      tickMsMax: tickMs.length ? Math.max(...tickMs) : 0,
      frameMsAvg: avg(frameMs),
      frameMsP95: percentile(frameMs, 0.95),
      frameMsMax: frameMs.length ? Math.max(...frameMs) : 0,
      tier: governor.tier,
      layers: layers.length,
    });

    // ---- escrita no DOM
    const busFrame: LensFrame = { x: 0, y: 0, r: 0, vx: 0, vy: 0, halftone: true };
    const hideAll = () => {
      emitLens(scene, null);
      updateLinks(0, 0, 1, 1, false);
      alignCopies(0, 0, 1, 1, 1, false);
      for (const l of layers) l.style.visibility = 'hidden';
      ring.hidden = true;
      dot.hidden = true;
    };

    const write = (flags: ReturnType<typeof tierFlags>) => {
      const x = sx.x;
      const y = sy.x;
      const r = Math.max(0, sr.x);
      const hasLens = r >= 0.5;
      if (!hasLens) {
        hideAll();
        return;
      }
      const S = flags.magnify && magOn ? MAGNIFY : 1;
      const sq = flags.squash ? squashFactors(sx.v, sy.v, VMAX, motionTokens.squashMax) : { sx: 1, sy: 1 };
      const rx = r * sq.sx;
      const ry = r * sq.sy;
      const covered = r * S * Math.max(sq.sx, sq.sy) >= coverRadius(x, y, W, H) * 1.01;
      const clip = covered ? 'none' : lensClip(x, y, rx / S, ry / S);
      const transform = S === 1 ? '' : `scale(${S})`;
      const origin = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
      for (const l of layers) {
        const st = l.style;
        st.visibility = 'visible';
        st.clipPath = clip;
        if (S === 1) {
          if (st.transform) st.transform = '';
        } else {
          st.transformOrigin = origin;
          st.transform = transform;
        }
      }
      // Profundidade: o campo de ondas desliza contra o movimento da lente (camada mais ao fundo).
      // O deslocamento some conforme a lente se abre (> 260 px de raio): em tela cheia só custaria raster.
      if (fields.length && parOn) {
        const pf = r <= 260 ? 1 : r >= 520 ? 0 : (520 - r) / 260;
        const fx = (-(x - W / 2) * PARALLAX_X * pf).toFixed(1);
        const fy = (-(y - H / 2) * PARALLAX_Y * pf).toFixed(1);
        // Sem deslocamento = sem transform: translate3d(0) ainda cria camada própria e encarece o raster.
        const t = pf === 0 ? '' : `translate3d(${fx}px, ${fy}px, 0)`;
        if (t !== lastT) {
          lastT = t;
          for (const f of fields) f.style.transform = t;
        }
      }
      updateLinks(x, y, rx, ry, true);
      alignCopies(x, y, rx, ry, S, true);
      // Meio-tom da fonte: desenha no mesmo quadro, em volta da borda visível da lente.
      busFrame.x = x;
      busFrame.y = y;
      busFrame.r = r;
      busFrame.vx = sx.v;
      busFrame.vy = sy.v;
      busFrame.halftone = flags.halftone;
      emitLens(scene, busFrame);
      ring.hidden = false;
      ring.dataset.touch = String(touch.active || lastKind === 'touch');
      ring.style.width = `${2 * r}px`;
      ring.style.height = `${2 * r}px`;
      ring.style.transform = `translate3d(${(x - r).toFixed(1)}px, ${(y - r).toFixed(1)}px, 0) scale(${sq.sx.toFixed(4)}, ${sq.sy.toFixed(4)})`;

      const dotAtLens = lastKind === 'touch' || kbEl !== null || capture !== null;
      // Tablet (links visíveis): o ponto no centro da lupa taparia a letra do link; a haste já indica o toque.
      const tabletLoupe = lastKind === 'touch' && Number.isFinite(navClearR);
      const showDot = (!mouse.hoverLink || dotAtLens) && !tabletLoupe;
      dot.hidden = !showDot;
      if (showDot) dot.style.transform = `translate3d(${(dotAtLens ? x : px.x).toFixed(1)}px, ${(dotAtLens ? y : px.y).toFixed(1)}px, 0)`;
    };

    // ---- alvos
    const radii = () => {
      const mobile = lastKind === 'touch';
      // Proporção: em telas menores que o quadro de 1440 a lente encolhe junto com a composição.
      const k = mobile ? 1 : Math.max(0.62, Math.min(1, W / 1440));
      // Cenas com lente própria (Works): mesmo diâmetro em repouso e sobre alvos; vem de data-lens-d no escopo
      const custom = Number(root.dataset.lensD) || 0;
      const customHover = Number(root.dataset.lensHoverD) || 0;
      return {
        rest: mobile ? touchRest() : ((custom || L['lens-rest-d']) / 2) * k,
        hover: ((customHover || custom || L['lens-hover-d']) / 2) * k,
        open: (mobile ? L['lens-open-m'] : L['lens-open-d']) / 2,
      };
    };

    const sweepTarget = (now: number) => {
      const t = now / 1000;
      target.x = W * (0.5 + 0.28 * Math.sin((2 * Math.PI * t) / 9));
      target.y = H * (0.48 + 0.18 * Math.sin((2 * Math.PI * t) / 11.7 + 1));
      target.r = touchRest();
    };

    const fitRadius = (er: DOMRect, cap: number) => Math.max(48, Math.min(cap, Math.max(er.width, er.height) / 2 + 30));

    /** Centraliza a lente no elemento e ajusta o raio ao seu tamanho (mín. 48 px, máx. `cap`). */
    const frameElement = (el: Element, cap: number) => {
      const er = el.getBoundingClientRect();
      const c = local(er.left + er.width / 2, er.top + er.height / 2);
      target.x = c.x;
      target.y = c.y;
      target.r = fitRadius(er, cap);
    };

    const computeTargets = (now: number, flags: ReturnType<typeof tierFlags>) => {
      const rd = radii();
      const cap = flags.maxRadius;
      if (escaped) {
        target.r = 0;
      } else if (kbEl) {
        frameElement(kbEl, rd.hover);
        if (kbEl.closest('[data-lens-hide]')) target.r = 0;
      } else if (touch.active && touch.shown) {
        if (touch.open) {
          target.x = px.x;
          target.y = px.y;
          target.r = rd.open;
        } else {
          target.x = px.x;
          target.y = px.y - L['lens-touch-offset'];
          target.r = touchRest();
        }
      } else if (mouse.inside && lastKind === 'mouse') {
        target.x = px.x;
        target.y = px.y;
        target.r = mouse.hide ? 0 : mouse.pressed ? rd.open : mouse.hoverTarget ? rd.hover : rd.rest;
      } else if (coarseMq.matches && !reducedMotion && visible && now >= sweepAt && now < sweepUntil && !touch.active) {
        lastKind = 'touch';
        sweepTarget(now);
      } else {
        target.r = 0;
      }
      target.r = Math.min(target.r, cap);
    };

    // ---- ticker
    const stop = () => {
      running = false;
      removeTick?.();
      removeTick = null;
    };

    const tick = (_time: number, deltaMs: number) => {
      if (disposed) return;
      const t0 = debug ? performance.now() : 0;
      const now = performance.now();
      const dt = Math.min(deltaMs / 1000, 1 / 30);
      const tier = govOn ? governor.push(deltaMs, now) : 0;
      const flags = tierFlags(tier);
      if (debug) frameMs.push(deltaMs);

      if (flags.off || !visible) {
        hideAll();
        stop();
        return;
      }

      computeTargets(now, flags);
      if (sr.x < 0.5 && target.r >= 0.5) {
        sx.x = target.x;
        sy.x = target.y;
        sx.v = 0;
        sy.v = 0;
      }
      if (flags.spring) {
        stepSpring(sx, target.x, spring, dt);
        stepSpring(sy, target.y, spring, dt);
        stepSpring(sr, target.r, target.r < sr.x - 0.5 ? springClose : springOpen, dt);
      } else {
        sx.x = target.x;
        sy.x = target.y;
        sr.x = target.r;
        sx.v = sy.v = sr.v = 0;
      }
      phase = phaseFixed ?? Math.max(-0.2, Math.min(0.2, (sx.x / Math.max(1, W) - 0.5) * 0.4));
      applyLetters(phase);
      write(flags);

      const sweeping = coarseMq.matches && !reducedMotion && !touch.active && lastKind === 'touch' && target.r > 0;
      const settled = atRest(sx, target.x) && atRest(sy, target.y) && atRest(sr, target.r) && !sweeping;
      if (settled) stop();

      if (debug) {
        tickMs.push(performance.now() - t0);
        if (tickMs.length > 1200) tickMs.splice(0, tickMs.length - 1200);
        if (frameMs.length > 1200) frameMs.splice(0, frameMs.length - 1200);
      }
    };

    const kick = () => {
      if (running || reducedMotion || disposed || capture !== null) return;
      running = true;
      removeTick = motionRef.current.onTick(tick);
    };

    // ---- modo estático (reduced motion, capture)
    const drawStatic = (x: number, y: number, r: number) => {
      sx.x = x;
      sy.x = y;
      sr.x = r;
      sx.v = sy.v = sr.v = 0;
      target.x = x;
      target.y = y;
      target.r = r;
      applyLetters(phaseFixed ?? 0);
      write(tierFlags(0));
    };

    // ---- eventos
    const isLink = (el: EventTarget | null) => el instanceof Element && el.closest('a, summary, button') !== null;
    const isHide = (el: EventTarget | null) => el instanceof Element && el.closest('[data-lens-hide]') !== null;
    const isTarget = (el: EventTarget | null) => el instanceof Element && el.closest('[data-lens-target]') !== null;
    const setActive = (on: boolean) => {
      root.dataset.lensActive = String(on);
    };

    const onMove = (e: PointerEvent) => {
      escaped = false;
      kbEl = null;
      focusRing.hidden = true;
      const p = local(e.clientX, e.clientY);
      px.x = p.x;
      px.y = p.y;
      if (e.pointerType === 'touch') {
        lastKind = 'touch';
        if (touch.active) kick();
        return;
      }
      lastKind = 'mouse';
      mouse.inside = true;
      mouse.hoverTarget = isTarget(e.target);
      mouse.hoverLink = isLink(e.target);
      mouse.hide = isHide(e.target);
      setActive(true);
      if (reducedMotion) return;
      kick();
    };

    const onDown = (e: PointerEvent) => {
      escaped = false;
      const p = local(e.clientX, e.clientY);
      px.x = p.x;
      px.y = p.y;
      if (e.pointerType === 'touch') {
        lastKind = 'touch';
        touch.active = true;
        touch.shown = false;
        touch.open = false;
        touch.id = e.pointerId;
        sweepAt = Number.POSITIVE_INFINITY;
        if (reducedMotion) {
          drawStatic(px.x, px.y - L['lens-touch-offset'], touchRest());
          return;
        }
        window.clearTimeout(showTimer);
        window.clearTimeout(holdTimer);
        showTimer = window.setTimeout(() => {
          touch.shown = true;
          kick();
        }, TOUCH_SHOW_MS);
        holdTimer = window.setTimeout(() => {
          if (!touch.active) return;
          touch.open = true;
          if ('vibrate' in navigator) navigator.vibrate(8);
          kick();
        }, HOLD_OPEN_MS);
        return;
      }
      lastKind = 'mouse';
      mouse.inside = true;
      if (isLink(e.target)) return;
      mouse.pressed = true;
      if (reducedMotion) {
        drawStatic(px.x, px.y, L['lens-rest-d'] / 2);
        return;
      }
      kick();
    };

    const release = () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(holdTimer);
      mouse.pressed = false;
      if (touch.active) {
        touch.active = false;
        touch.shown = false;
        touch.open = false;
        // sem retomar o passeio: a lupa solta do dedo some e deixa o texto à vista
        sweepAt = Number.POSITIVE_INFINITY;
      }
      if (!reducedMotion) kick();
    };

    const onLeave = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      mouse.inside = false;
      mouse.pressed = false;
      mouse.hoverLink = false;
      mouse.hide = false;
      setActive(false);
      if (!reducedMotion) kick();
    };

    const onFocusIn = (e: FocusEvent) => {
      const el = e.target;
      if (!(el instanceof Element) || !el.matches(':focus-visible') || !root.contains(el)) return;
      kbEl = el;
      escaped = false;
      mouse.inside = false;
      setActive(false);
      const er = el.getBoundingClientRect();
      const o = local(er.left, er.top);
      focusRing.hidden = false;
      focusRing.style.left = `${o.x}px`;
      focusRing.style.top = `${o.y}px`;
      focusRing.style.width = `${er.width}px`;
      focusRing.style.height = `${er.height}px`;
      if (reducedMotion) {
        const c = local(er.left + er.width / 2, er.top + er.height / 2);
        drawStatic(c.x, c.y, fitRadius(er, L['lens-hover-d'] / 2));
      } else kick();
    };

    const onFocusOut = () => {
      kbEl = null;
      focusRing.hidden = true;
      if (reducedMotion) {
        drawStatic(0, 0, 0);
        hideAll();
      } else kick();
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      escaped = true;
      if (reducedMotion) hideAll();
      else kick();
    };

    const onContext = (e: Event) => {
      if (touch.active) e.preventDefault();
    };

    const io = new IntersectionObserver(
      (entries) => {
        const wasVisible = visible;
        visible = entries.some((en) => en.isIntersecting);
        if (visible) {
          if (!wasVisible && sweepArmed && !touch.active) {
            sweepAt = performance.now() + SWEEP_START_MS;
            sweepUntil = sweepAt + SWEEP_MS;
            window.setTimeout(() => kick(), SWEEP_START_MS + 50); // acorda o ticker quando o passeio começa
          }
          sweepArmed = false;
        }
        root.dataset.lensVisible = String(visible);
        if (visible) kick();
        else stop();
      },
      { threshold: 0 },
    );
    io.observe(root);

    const ro = new ResizeObserver(() => {
      refreshBox();
      measureLetters();
      if (capture === null && !running) kick();
    });
    ro.observe(root);
    const onScroll = () => {
      refreshBox();
    };

    // ---- captura estática para comparação com o Figma
    const startCapture = () => {
      refreshBox();
      measureLetters();
      if (capture === 'plain') {
        applyLetters(phaseFixed ?? 0);
        hideAll();
      } else if (capture === 'loupe') {
        lastKind = 'touch';
        touch.active = true;
        const tx = Number(params.get('tx') ?? '270');
        const ty = Number(params.get('ty') ?? '470');
        px.x = tx;
        px.y = ty;
        drawStatic(tx, ty - L['lens-touch-offset'], Number(params.get('ld') ?? String(L['lens-rest-m'])) / 2);
      } else {
        lastKind = 'mouse';
        const lx = Number(params.get('lx') ?? '1100');
        const ly = Number(params.get('ly') ?? '330');
        px.x = lx;
        px.y = ly;
        drawStatic(lx, ly, Number(params.get('ld') ?? String(L['lens-rest-d'])) / 2);
      }
      html.dataset.lensReady = '1';
    };

    if (capture !== null) {
      startCapture();
    } else {
      refreshBox();
      measureLetters();
      root.addEventListener('pointermove', onMove, { passive: true });
      root.addEventListener('pointerdown', onDown, { passive: true });
      root.addEventListener('pointerup', release, { passive: true });
      root.addEventListener('pointercancel', release, { passive: true });
      root.addEventListener('pointerleave', onLeave, { passive: true });
      root.addEventListener('focusin', onFocusIn);
      root.addEventListener('focusout', onFocusOut);
      root.addEventListener('contextmenu', onContext);
      window.addEventListener('keydown', onKey);
      window.addEventListener('scroll', onScroll, { passive: true });
      if (coarseMq.matches && !reducedMotion) {
        lastKind = 'touch';
        window.setTimeout(() => kick(), SWEEP_START_MS);
      }
      html.dataset.lensReady = '1';
    }

    if (debug) {
      (window as unknown as { __lens: unknown }).__lens = {
        stats,
        resetStats: () => {
          tickMs.length = 0;
          frameMs.length = 0;
        },
        get tier() {
          return governor.tier;
        },
        state: () => ({ x: sx.x, y: sy.x, r: sr.x, target: { ...target }, phase, running }),
      };
    }

    return () => {
      disposed = true;
      stop();
      window.clearTimeout(showTimer);
      window.clearTimeout(holdTimer);
      io.disconnect();
      ro.disconnect();
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerdown', onDown);
      root.removeEventListener('pointerup', release);
      root.removeEventListener('pointercancel', release);
      root.removeEventListener('pointerleave', onLeave);
      root.removeEventListener('focusin', onFocusIn);
      root.removeEventListener('focusout', onFocusOut);
      root.removeEventListener('contextmenu', onContext);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll);
      for (const l of layers.slice(1)) l.remove();
      hideAll();
      root.dataset.lensActive = 'false';
      html.classList.remove('lens-on');
      delete html.dataset.lensReady;
    };
  }, [ready, reducedMotion, scene]);

  return <LensCursor rootRef={rootRef} ringRef={ringRef} dotRef={dotRef} focusRef={focusRef} />;
}
