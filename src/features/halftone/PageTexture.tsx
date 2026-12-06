'use client';

import { useEffect, useRef } from 'react';
import { useMotion } from '@/motion/motion-context';
import { AMB_AMP, AMB_RGB, AMB_STILL_T, BG_COV, initGpu } from './gl';
import styles from './halftone.module.css';

const SQRT1_2 = 0.7071;
/** Mesma cor e mesma amplitude do fundo do Hero (constantes compartilhadas em gl.ts): a textura é uma só em todo o site. */
const COLOR = AMB_RGB;
const AMP = AMB_AMP;
/** Passo da malha como no Hero (8 px a 1440, proporcional à palavra, mínimo 4,5), para as duas texturas casarem na emenda. */
/** Entrada em diagonal ao carregar, e o cursor: raio cheio, alcance além dele (px) e quanto os pontos incham e se afastam. */
const INTRO_MS = 2200;
const CURSOR_R = 58;
const CURSOR_REACH = 190;
const CURSOR_SWELL = 0.14;
const CURSOR_PUSH = 0.06;
const pitchFor = (w: number) => {
  const wordW = w >= 768 ? (Math.min(w, 1440) * 1312) / 1440 : (Math.min(w, 741) * 350) / 390;
  return Math.max(4.5, (8 * wordW) / 1312);
};

/**
 * Textura de fundo da página inteira (a mesma malha de meio-tom do Hero, em loop), num canvas fixo atrás das seções.
 * Sempre ligada: o Hero lime a cobre e ela aparece sob a onda do Hero e nas demais seções (transparentes), exceto a Connection
 * (fundo próprio: a onda lime cobre a textura, como pedido). Mesma cor, amplitude, passo e ondas do fundo do Hero. Um RAF (gsap.ticker),
 * ~30 quadros/s, só com a aba visível; se o app cair abaixo de ~33 fps de forma sustentada a textura passa para ~15 quadros/s (continua se
 * movendo) e só congela se ainda assim o app seguir lento. Movimento reduzido: quadro estático. `?pt=0` desliga (comparação de custo).
 */
export function PageTexture() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const motion = useMotion();
  const motionRef = useRef(motion);
  useEffect(() => {
    motionRef.current = motion;
  });
  const { ready, reducedMotion } = motion;

  useEffect(() => {
    if (!ready) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('pt') === '0' || params.get('bg') === '0') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
    const gpu = gl ? initGpu(gl) : null;
    if (!gl || !gpu) return;

    const fixedT = params.get('capture') !== null || reducedMotion ? AMB_STILL_T : null;
    let count = 0;
    let rmax = 1;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let shown = false;
    let frozen = false;
    let lastDraw = -1e9;
    let interval = 30;
    let removeTick: (() => void) | null = null;
    let lost = false;
    let disposed = false;
    let timer = 0;
    const dts: number[] = [];
    // Movimento: entrada (introStart), cursor suavizado (cx, cy, vx, vy, s = força 0..1) e rolagem. Parado com movimento reduzido ou em captura.
    let introStart = -1;
    let tx = -1e5;
    let ty = -1e5;
    let cx = -1e5;
    let cy = -1e5;
    let vx = 0;
    let vy = 0;
    let s = 0;
    let want = 0;
    let scrollY = window.scrollY;
    let lastStep = performance.now();

    const draw = () => {
      if (!shown || lost || frozen && lastDraw > 0 && fixedT === null) return;
      const now = performance.now();
      lastDraw = now;
      const { gl: g, u } = gpu;
      let intro = 1;
      if (fixedT === null) {
        if (introStart < 0) introStart = now;
        intro = Math.min(1, (now - introStart) / INTRO_MS);
        const dt = Math.min(0.1, Math.max(0.001, (now - lastStep) / 1000));
        lastStep = now;
        const a = 1 - Math.exp(-dt * 12);
        const nx = cx + (tx - cx) * a;
        const ny = cy + (ty - cy) * a;
        vx = vx * 0.6 + Math.max(-900, Math.min(900, (nx - cx) / dt)) * 0.4;
        vy = vy * 0.6 + Math.max(-900, Math.min(900, (ny - cy) / dt)) * 0.4;
        cx = nx;
        cy = ny;
        s += (want - s) * (1 - Math.exp(-dt * 5));
      }
      g.clear(g.COLOR_BUFFER_BIT);
      if (s > 0.02) {
        g.uniform2f(u.uLens ?? null, cx, cy);
        g.uniform4f(u.uA ?? null, CURSOR_R * s, (CURSOR_R + CURSOR_REACH) * s, vx, vy);
      } else {
        g.uniform2f(u.uLens ?? null, -1e5, -1e5);
        g.uniform4f(u.uA ?? null, 1, 2, 0, 0);
      }
      g.uniform4f(u.uB ?? null, intro, CURSOR_SWELL, CURSOR_PUSH, rmax);
      g.uniform4f(u.uC ?? null, 2, fixedT ?? now / 1000, AMP, fixedT === null ? scrollY : 0);
      g.drawArrays(g.POINTS, 0, count);
    };

    const onPointer = (e: PointerEvent) => {
      if (fixedT !== null) return;
      tx = e.clientX;
      ty = e.clientY;
      if (s < 0.03) {
        cx = tx;
        cy = ty;
      }
      want = 1;
    };
    const onPointerOff = () => {
      want = 0;
    };
    // toque/caneta: ao soltar o dedo o efeito sai; com o mouse, soltar o botão não muda nada
    const onTouchEnd = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') want = 0;
    };
    const onScrollY = () => {
      scrollY = window.scrollY;
    };

    const build = () => {
      if (disposed) return;
      w = window.innerWidth;
      h = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const pts: number[] = [];
      const PITCH = pitchFor(w);
      const n = Math.ceil(Math.hypot(w, h) / PITCH / SQRT1_2 / 2) + 2;
      const cx = w / 2;
      const cy = h / 2;
      for (let a = -n; a <= n; a += 1) {
        for (let b = -n; b <= n; b += 1) {
          const x = cx + (a - b) * PITCH * SQRT1_2;
          const y = cy + (a + b) * PITCH * SQRT1_2;
          if (x < 0 || x > w || y < 0 || y > h) continue;
          const noise = (((Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1) + 1) % 1;
          pts.push(x, y, BG_COV, x * 0.0033 - y * 0.0027 + noise);
        }
      }
      count = pts.length / 4;
      rmax = 0.5 * PITCH * 1.3;      const { gl: g, u, prog, buf } = gpu;
      g.bindBuffer(g.ARRAY_BUFFER, buf);
      g.bufferData(g.ARRAY_BUFFER, Float32Array.from(pts), g.STATIC_DRAW);
      const loc = g.getAttribLocation(prog, 'aP');
      g.enableVertexAttribArray(loc);
      g.vertexAttribPointer(loc, 4, g.FLOAT, false, 16, 0);
      g.viewport(0, 0, canvas.width, canvas.height);
      g.uniform2f(u.uArea ?? null, 0, 0);
      g.uniform2f(u.uSize ?? null, w, h);
      g.uniform1f(u.uDpr ?? null, dpr);
      g.uniform3f(u.uColor ?? null, COLOR[0], COLOR[1], COLOR[2]);
      g.uniform2f(u.uLens ?? null, -1e5, -1e5);
      g.uniform4f(u.uA ?? null, 1, 2, 0, 0);
      g.uniform4f(u.uB ?? null, 1, CURSOR_SWELL, CURSOR_PUSH, rmax);
      onScroll();
      draw();
    };

    // sempre ligada: o Hero lime a cobre, mas a faixa escura abaixo da onda do Hero já a mostra (visibility some do compositor quando invisível)
    function onScroll() {
      const o = 1;
      canvas!.style.opacity = o.toFixed(3);
      const vis = o > 0.01;
      if (vis !== shown) {
        shown = vis;
        canvas!.style.visibility = vis ? 'visible' : 'hidden';
        canvas!.dataset.shown = String(vis);
        if (vis) draw();
      }
    }

    const tick = (_t: number, deltaMs: number) => {
      if (disposed || !shown || lost || document.hidden || fixedT !== null) return;
      dts.push(deltaMs);
      if (dts.length > 90) dts.shift();
      if (dts.length === 90 && dts.reduce((a, b) => a + b, 0) / 90 > 30) {
        // 1º degrau: desenha a ~15 quadros/s (o movimento continua); só congela se o app seguir lento mesmo assim
        if (interval < 60) {
          interval = 66;
          dts.length = 0;
          canvas.dataset.slow = 'true';
        } else {
          // congela já no desenho final (entrada completa, cursor fora), nunca no meio da entrada
          introStart = -1e9;
          want = 0;
          s = 0;
          draw();
          frozen = true;
          canvas.dataset.frozen = 'true';
          removeTick?.();
          removeTick = null;
          return;
        }
      }
      if (performance.now() - lastDraw < interval) return;
      draw();
    };

    const rebuildSoon = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(build, 120);
    };
    const onLost = (e: Event) => {
      e.preventDefault();
      lost = true;
    };
    const onRestored = () => {
      lost = false;
      build();
    };

    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('scroll', onScrollY, { passive: true });
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('pointerup', onTouchEnd, { passive: true });
    window.addEventListener('pointercancel', onTouchEnd, { passive: true });
    document.documentElement.addEventListener('pointerleave', onPointerOff);
    window.addEventListener('blur', onPointerOff);
    window.addEventListener('resize', rebuildSoon);
    build();
    if (fixedT === null) removeTick = motionRef.current.onTick(tick);

    return () => {
      disposed = true;
      window.clearTimeout(timer);
      removeTick?.();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('scroll', onScrollY);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerup', onTouchEnd);
      window.removeEventListener('pointercancel', onTouchEnd);
      document.documentElement.removeEventListener('pointerleave', onPointerOff);
      window.removeEventListener('blur', onPointerOff);
      window.removeEventListener('resize', rebuildSoon);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
    };
  }, [ready, reducedMotion]);

  return <canvas ref={canvasRef} className={styles.page} data-page-texture aria-hidden="true" />;
}
