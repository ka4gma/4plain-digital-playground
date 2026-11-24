'use client';

import { useEffect, useRef } from 'react';
import { subscribeLens, type LensFrame } from '@/features/lens/lens-bus';
import { useMotion } from '@/motion/motion-context';
import { AMB_AMP, AMB_RGB, AMB_STILL_T, BG_COV, initGpu, parseColor, type Gpu } from './gl';
import styles from './halftone.module.css';

/** Passo da malha em px de design (1440). Escala com a largura da palavra. */
const PITCH = 8;
const PITCH_MIN = 4.5;
/** Quanto a malha se abre em volta da lente e quanto o movimento arrasta os pontos. */
const SWELL = 0.03;
const PUSH = 0.05;
/** Alcance do meio-tom além da borda da lente (em raios). */
const REACH = 1.7;
const SQRT1_2 = 0.7071;
const TAU = Math.PI * 2;

interface Lattice {
  n: number;
  /** Caixa dos pontos (px da camada): longe dela o meio-tom nem é desenhado. */
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  /** Caixa das letras: o contorno da fonte (DOM) só é mascarado quando a lente está perto dela. */
  wMinX: number;
  wMaxX: number;
  wMinY: number;
  wMaxY: number;
  /** Interleaved: x, y (px da camada), cobertura, fase (ciclos). */
  data: Float32Array;
  g: number;
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Meio-tom na fonte e no fundo do Hero. Quando a lente passa sobre a palavra, a fonte se desfaz em pontos em volta da borda
 * dela (miolo da lente = lime sólido; borda = pontos que encolhem). Só a palavra recebe o efeito; o resto segue como estava.
 *
 * Não tem RAF próprio: desenha dentro do tick do controlador da lente (lens-bus). WebGL (um contexto, pontos),
 * com Canvas 2D de reserva. `aria-hidden`. Sem JS ou sem lente, nada é desenhado e o Hero é o aprovado.
 * O governador de qualidade desliga o meio-tom no primeiro degrau (é decorativo).
 */
export function HalftoneWord({ scene }: { scene: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const motion = useMotion();
  const motionRef = useRef(motion);
  useEffect(() => {
    motionRef.current = motion;
  });
  const { ready, reducedMotion } = motion;

  useEffect(() => {
    if (!ready) return;
    // `?ht=0` desliga o meio-tom (comparação de custo; mesmo padrão dos parâmetros ?mag=0, ?par=0 da lente)
    if (new URLSearchParams(window.location.search).get('ht') === '0') return;
    const canvas = canvasRef.current;
    const root = canvas?.closest<HTMLElement>(`[data-reveal-scope="${scene}"]`);
    const word = root?.querySelector<HTMLElement>('[data-lens-layer="plain"] [data-lens-target="word"]');
    const revealed = root?.querySelector<HTMLElement>('[data-lens-layer="revealed"]');
    if (!canvas || !root || !word || !revealed) return;

    // WebGL primeiro; se não houver, Canvas 2D (arcos). Um canvas só aceita um dos dois.
    const gl = canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      powerPreference: 'low-power',
    });
    let gpu: Gpu | null = gl ? initGpu(gl) : null;
    const ctx2d = gl ? null : canvas.getContext('2d');
    if (!gpu && !ctx2d) return;

    let lat: Lattice | null = null;
    // área do canvas e da palavra, em coordenadas da camada (mesmas do controlador da lente)
    let areaL = 0;
    let areaT = 0;
    let areaW = 1;
    let areaH = 1;
    let wordL = 0;
    let wordT = 0;
    let dpr = 1;
    let color = '#cbd32f';
    // cor dos pontos da textura de fundo: `--ps-ambient` da cena (Hero lime: pontos olive) ou o cinza padrão sobre fundo escuro
    let ambRgb: [number, number, number] = AMB_RGB;
    let masked = '';
    let painted = false;
    let shown = false;
    let curFrame: LensFrame | null = null;
    const params = new URLSearchParams(window.location.search);
    // textura de fundo: só em WebGL; `?bg=0` desliga (comparação de custo)
    let ambientOn = gl !== null && params.get('bg') !== '0';
    const fixedT = params.get('capture') !== null || reducedMotion ? AMB_STILL_T : null;
    let inView = true;
    let lastRender = -1e9;
    const dts: number[] = [];
    // Canvas 2D: retângulo desenhado no quadro anterior (só ele é limpo)
    let dirty: { l: number; t: number; r: number; b: number } | null = null;
    let lost = false;
    let disposed = false;
    let timer = 0;

    const setPainted = (v: boolean) => {
      if (v === painted) return;
      painted = v;
      canvas.dataset.painted = String(v); // gancho de teste e de depuração: há halo da lente desenhado
    };

    // Fora de uso a camada some do compositor (um canvas WebGL parado ainda custa composição).
    const setShown = (v: boolean) => {
      if (v === shown) return;
      shown = v;
      canvas.style.visibility = v ? 'visible' : 'hidden';
      canvas.dataset.ambient = String(v && ambientOn);
    };

    const setMask = (v: string) => {
      if (v === masked) return;
      masked = v;
      word.style.setProperty('-webkit-mask-image', v || 'none');
      word.style.setProperty('mask-image', v || 'none');
    };

    const clear = () => {
      if (gpu) {
        if (lost) return;
        setPainted(false);
        setShown(false);
        gpu.gl.clear(gpu.gl.COLOR_BUFFER_BIT);
        return;
      }
      if (!ctx2d || !dirty) return;
      setPainted(false);
      ctx2d.setTransform(dpr, 0, 0, dpr, -areaL * dpr, -areaT * dpr);
      ctx2d.clearRect(dirty.l, dirty.t, dirty.r - dirty.l, dirty.b - dirty.t);
      dirty = null;
    };

    const upload = () => {
      if (!gpu || !lat || lost) return;
      const { gl: g } = gpu;
      g.bindBuffer(g.ARRAY_BUFFER, gpu.buf);
      g.bufferData(g.ARRAY_BUFFER, lat.data, g.STATIC_DRAW);
      const loc = g.getAttribLocation(gpu.prog, 'aP');
      g.enableVertexAttribArray(loc);
      g.vertexAttribPointer(loc, 4, g.FLOAT, false, 16, 0);
      // Uniformes que só mudam com o layout: uma vez por build, não por quadro.
      const c = parseColor(color);
      g.viewport(0, 0, canvas.width, canvas.height);
      g.uniform2f(gpu.u.uArea ?? null, areaL, areaT);
      g.uniform2f(gpu.u.uSize ?? null, areaW, areaH);
      g.uniform1f(gpu.u.uDpr ?? null, dpr);
      g.uniform3f(gpu.u.uColor ?? null, c[0], c[1], c[2]);
      // Aquecimento: um desenho com tudo recortado força a compilação do pipeline agora, não no primeiro hover (~180 ms medidos).
      g.uniform2f(gpu.u.uLens ?? null, -1e5, -1e5);
      g.uniform4f(gpu.u.uA ?? null, 1, 2, 0, 0);
      g.uniform4f(gpu.u.uB ?? null, 0, 0, 0, 1);
      g.uniform4f(gpu.u.uC ?? null, 0, 0, 0, 0);
      g.clear(g.COLOR_BUFFER_BIT);
      g.drawArrays(g.POINTS, 0, lat.n);
    };

    /** Cobertura da fonte: a mesma face e posição do <h1> (linha de base lida de um inline-block vazio). */
    const build = () => {
      if (disposed) return;
      const rr = root.getBoundingClientRect();
      const wr = word.getBoundingClientRect();
      if (wr.width < 8) return;
      const cs = getComputedStyle(word);
      const fs = parseFloat(cs.fontSize) || 1;
      const marker = document.createElement('i');
      marker.style.cssText = 'display:inline-block;width:0;height:0';
      word.appendChild(marker);
      const base = wr.top - rr.top + marker.offsetTop;
      marker.remove();

      wordL = wr.left - rr.left;
      wordT = wr.top - rr.top;
      const pad = Math.ceil(fs * 0.08);
      void pad;
      // o meio-tom cobre a cena inteira (fonte + fundo); só o que fica sob o cabeçalho e a dica de rolagem é poupado
      areaL = 0;
      areaT = 0;
      const w = Math.ceil(rr.width);
      const h = Math.ceil(rr.height);
      areaW = w;
      areaH = h;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      canvas.style.transform = `translate(${areaL}px, ${areaT}px)`;
      dirty = null;
      setPainted(false);

      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const g = off.getContext('2d', { willReadFrequently: true });
      if (!g) return;
      g.fillStyle = '#fff';
      g.font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
      g.textBaseline = 'alphabetic';
      g.fillText(word.textContent ?? '', wordL - areaL, base - areaT);
      const a = g.getImageData(0, 0, w, h).data;
      const alpha = new Uint8Array(w * h);
      let x0 = w;
      let y0 = h;
      let x1 = 0;
      let y1 = 0;
      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          const v = a[(y * w + x) * 4 + 3] ?? 0;
          alpha[y * w + x] = v;
          if (v > 8) {
            if (x < x0) x0 = x;
            if (x > x1) x1 = x;
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;
          }
        }
      }
      if (x1 <= x0 || y1 <= y0) {
        lat = null;
        return;
      }
      // malha a 45° (clássica do meio-tom); cobertura média por célula (3×3 amostras)
      const g8 = Math.max(PITCH_MIN, (PITCH * wr.width) / 1312);
      const cx = (x0 + x1) / 2;
      const cy = (y0 + y1) / 2;
      const n = Math.ceil(Math.hypot(w, h) / g8 / SQRT1_2 / 2) + 2;
      const pts: number[] = [];
      const o3 = [-g8 / 3, 0, g8 / 3];
      for (let u = -n; u <= n; u += 1) {
        for (let v = -n; v <= n; v += 1) {
          const x = cx + (u - v) * g8 * SQRT1_2;
          const y = cy + (u + v) * g8 * SQRT1_2;
          if (x < 0 || x > w || y < 0 || y > h) continue;
          let sum = 0;
          for (const oy of o3) {
            for (const ox of o3) {
              const sx = Math.round(x + ox);
              const sy = Math.round(y + oy);
              if (sx >= 0 && sx < w && sy >= 0 && sy < h) sum += alpha[sy * w + sx] ?? 0;
            }
          }
          const c = Math.max(sum / (9 * 255), BG_COV);
          // fase estável por ponto, em ciclos (sem Math.random: o desenho é reproduzível)
          const noise = (((Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1) + 1) % 1;
          pts.push(x + areaL, y + areaT, c, x * 0.0033 - y * 0.0027 + noise);
        }
      }
      lat = {
        n: pts.length / 4,
        data: Float32Array.from(pts),
        g: g8,
        minX: areaL,
        maxX: areaL + w,
        minY: areaT,
        maxY: areaT + h,
        wMinX: x0 + areaL,
        wMaxX: x1 + areaL,
        wMinY: y0 + areaT,
        wMaxY: y1 + areaT,
      };
      const bg = getComputedStyle(revealed).backgroundColor;
      if (bg && bg !== 'rgba(0, 0, 0, 0)') color = bg;
      const amb = getComputedStyle(root).getPropertyValue('--ps-ambient').trim();
      ambRgb = amb ? parseColor(amb) : AMB_RGB;
      upload();
      render();
    };

    const rebuildSoon = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(build, 120);
    };

    const drawGpu = (lens: { f: LensFrame; R: number; reach: number; vx: number; vy: number } | null, rmax: number, t: number) => {
      if (!gpu || !lat || lost) return;
      const { gl: g, u } = gpu;
      g.clear(g.COLOR_BUFFER_BIT);
      if (lens) {
        g.uniform2f(u.uLens ?? null, lens.f.x, lens.f.y);
        g.uniform4f(u.uA ?? null, lens.R, lens.reach, lens.vx, lens.vy);
        g.uniform4f(u.uB ?? null, t * 0.27, SWELL, PUSH, rmax);
      } else {
        g.uniform2f(u.uLens ?? null, -1e5, -1e5);
        g.uniform4f(u.uA ?? null, 1, 2, 0, 0);
        g.uniform4f(u.uB ?? null, 0, 0, 0, rmax);
      }
      if (ambientOn) {
        g.uniform4f(u.uC ?? null, 1, fixedT ?? t, AMB_AMP, 0);
        g.uniform3f(u.uColor ?? null, ambRgb[0], ambRgb[1], ambRgb[2]);
        g.drawArrays(g.POINTS, 0, lat.n);
      }
      if (lens) {
        const c = parseColor(color);
        g.uniform4f(u.uC ?? null, 0, 0, 0, 0);
        g.uniform3f(u.uColor ?? null, c[0], c[1], c[2]);
        g.drawArrays(g.POINTS, 0, lat.n);
      }
      setPainted(lens !== null);
      setShown(true);
    };

    const draw2d = (f: LensFrame, R: number, reach: number, rmax: number, t: number, vx: number, vy: number) => {
      if (!ctx2d || !lat) return;
      const L = lat;
      const reach2 = reach * reach;
      const inner2 = R * 0.9 * (R * 0.9);
      clear();
      ctx2d.setTransform(dpr, 0, 0, dpr, -areaL * dpr, -areaT * dpr);
      ctx2d.fillStyle = color;
      ctx2d.beginPath();
      const cycle = t * 0.27;
      for (let i = 0; i < L.n; i += 1) {
        const o = i * 4;
        const dx = (L.data[o] ?? 0) - f.x;
        if (dx > reach || dx < -reach) continue;
        const dy = (L.data[o + 1] ?? 0) - f.y;
        const d2 = dx * dx + dy * dy;
        if (d2 > reach2 || d2 < inner2) continue;
        const k = 1 - smooth(R, reach, Math.sqrt(d2));
        if (k <= 0.003) continue;
        const q = (L.data[o + 3] ?? 0) + cycle;
        const sh = Math.abs(q - Math.floor(q) - 0.5) * 2;
        const r = rmax * Math.sqrt(L.data[o + 2] ?? 0) * k * (1.15 - 0.15 * k) * (1 - 0.14 * sh);
        if (r < 0.5) continue;
        const mag = 1 + SWELL * k;
        const x = f.x + dx * mag + vx * PUSH * k;
        const y = f.y + dy * mag + vy * PUSH * k;
        ctx2d.moveTo(x + r, y);
        ctx2d.arc(x, y, r, 0, TAU);
      }
      ctx2d.fill();
      const pad = rmax + 4 + Math.abs(vx) * PUSH + Math.abs(vy) * PUSH;
      dirty = {
        l: f.x - reach - pad,
        t: f.y - reach - pad,
        r: f.x + reach + pad,
        b: f.y + reach + pad,
      };
      setPainted(true);
    };

    /** Desenha o quadro atual: textura de fundo (se ligada) + halo da lente (se houver lente sobre a cena). */
    const render = () => {
      lastRender = performance.now();
      const f = curFrame;
      let lensOn = false;
      if (f && lat) {
        const reach = f.r * REACH;
        const ox = Math.max(lat.minX - f.x, 0, f.x - lat.maxX);
        const oy = Math.max(lat.minY - f.y, 0, f.y - lat.maxY);
        lensOn = ox * ox + oy * oy <= reach * reach;
      }
      if (!lat || (!lensOn && !(gpu && ambientOn))) {
        clear();
        setMask('');
        return;
      }
      const rmax = 0.5 * lat.g * 1.3;
      const t = performance.now() / 1000;
      let lens: { f: LensFrame; R: number; reach: number; vx: number; vy: number } | null = null;
      if (lensOn && f) {
        const R = f.r;
        const reach = R * REACH;
        const vx = reducedMotion ? 0 : Math.max(-900, Math.min(900, f.vx));
        const vy = reducedMotion ? 0 : Math.max(-900, Math.min(900, f.vy));
        lens = { f, R, reach, vx, vy };
        if (!gpu) draw2d(f, R, reach, rmax, reducedMotion ? 0 : t, vx, vy);
      } else if (!gpu) {
        clear();
      }
      if (gpu) drawGpu(lens, rmax, reducedMotion ? 0 : t);
      // o contorno da fonte (DOM) some onde há pontos e volta na borda do alcance; só é mascarado quando a lente alcança as letras
      if (lens) {
        const wx = Math.max(lat.wMinX - lens.f.x, 0, lens.f.x - lat.wMaxX);
        const wy = Math.max(lat.wMinY - lens.f.y, 0, lens.f.y - lat.wMaxY);
        if (wx * wx + wy * wy <= lens.reach * lens.reach) {
          setMask(
            `radial-gradient(circle at ${(lens.f.x - wordL).toFixed(1)}px ${(lens.f.y - wordT).toFixed(1)}px, transparent ${(lens.R * 1.02).toFixed(1)}px, #000 ${(lens.reach * 0.98).toFixed(1)}px)`,
          );
          return;
        }
      }
      setMask('');
    };

    /** Evento da lente: guarda o quadro e desenha já (o halo acompanha o recorte no mesmo quadro). */
    const draw = (f: LensFrame | null) => {
      curFrame = f && f.r >= 0.5 && f.halftone ? f : null;
      render();
    };

    // Loop da textura: no gsap.ticker (único RAF do app), a ~30 quadros por segundo, só com a cena à vista.
    let removeTick: (() => void) | null = null;
    const onTick = (_time: number, deltaMs: number) => {
      if (disposed || !ambientOn || !lat || lost || !inView || document.hidden) return;
      const now = performance.now();
      // auto-proteção: se o app estiver abaixo de ~33 fps de forma sustentada, a textura congela no quadro atual
      dts.push(deltaMs);
      if (dts.length > 90) dts.shift();
      if (dts.length === 90 && dts.reduce((a, b) => a + b, 0) / 90 > 30) {
        ambientOn = false;
        canvas.dataset.ambient = 'false';
        return;
      }
      if (now - lastRender < 30) return;
      render();
    };
    if (ambientOn && !reducedMotion && fixedT === null) removeTick = motionRef.current.onTick(onTick);
    const io = new IntersectionObserver((entries) => {
      inView = entries.some((en) => en.isIntersecting);
    });
    io.observe(root);

    const onLost = (e: Event) => {
      e.preventDefault();
      lost = true;
      setMask('');
    };
    const onRestored = () => {
      lost = false;
      if (gl) gpu = initGpu(gl);
      upload();
    };
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);

    const unsub = subscribeLens(scene, draw);
    const ro = new ResizeObserver(rebuildSoon);
    ro.observe(root);
    void document.fonts.ready.then(build);
    document.fonts.addEventListener('loadingdone', rebuildSoon);

    return () => {
      disposed = true;
      window.clearTimeout(timer);
      unsub();
      removeTick?.();
      io.disconnect();
      ro.disconnect();
      document.fonts.removeEventListener('loadingdone', rebuildSoon);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      clear();
      setMask('');
    };
  }, [ready, reducedMotion, scene]);

  return <canvas ref={canvasRef} className={styles.canvas} data-halftone aria-hidden="true" />;
}
