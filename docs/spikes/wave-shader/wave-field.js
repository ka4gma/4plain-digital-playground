/**
 * EXPERIMENTO 01: campo de deformação da onda 4plain (protótipo isolado, não integrado ao app).
 *
 * Geometria: cúbica de "Wave Shape" (Figma 17:3), 1440 de largura:
 *   P0 (0, 20.78)  P1 (360, 92.78)  P2 (1080, -51.21)  P3 (1440, 20.78)  (periódica em x).
 * Tudo no shader nasce dessa curva: nenhuma noise, nenhum gradiente de cor. A curva é amostrada
 * numa tabela (textura 512 × 1) e usada de três modos: (1) as sete linhas, (2) como função de
 * deformação do domínio (a onda deforma a própria onda, em escalas e fases diferentes), (3) na
 * relaxação dentro da lente (a deformação some e restam as sete curvas originais).
 *
 * Contrato: um canvas, sem RAF próprio (o host chama render(t); no app seria o gsap.ticker),
 * DPR limitado a 1,5, pausa por IntersectionObserver (`visible`), perda de contexto tratada,
 * sem WebGL ou sem derivadas = `supported:false` (o host mostra o SVG estático).
 */
const WAVE = { x1: 360, x2: 1080, x3: 1440, y0: 20.78, y1: 92.78, y2: -51.21, y3: 20.78 };
const N = 512; // amostras da tabela

/** y da cúbica da marca em função de x, menos o y inicial. x(t) é monotônica: inverte por Newton. */
export function waveY(x) {
  let t = x / WAVE.x3;
  for (let i = 0; i < 8; i += 1) {
    const it = 1 - t;
    const xt = 3 * it * it * t * WAVE.x1 + 3 * it * t * t * WAVE.x2 + t * t * t * WAVE.x3;
    const dx = 3 * it * it * WAVE.x1 + 6 * it * t * (WAVE.x2 - WAVE.x1) + 3 * t * t * (WAVE.x3 - WAVE.x2);
    t = Math.min(1, Math.max(0, t - (xt - x) / Math.max(dx, 1)));
  }
  const it = 1 - t;
  return it * it * it * WAVE.y0 + 3 * it * it * t * WAVE.y1 + 3 * it * t * t * WAVE.y2 + t * t * t * WAVE.y3 - WAVE.y0;
}

const WMIN = -60;
const WMAX = 45;

function buildTable() {
  const bytes = new Uint8Array(N * 4);
  for (let i = 0; i < N; i += 1) {
    const v = Math.min(1, Math.max(0, (waveY((i / N) * WAVE.x3) - WMIN) / (WMAX - WMIN)));
    const hi = Math.floor(v * 255);
    bytes[i * 4] = hi;
    bytes[i * 4 + 1] = Math.round((v * 255 - hi) * 255);
    bytes[i * 4 + 2] = 0;
    bytes[i * 4 + 3] = 255;
  }
  return bytes;
}

const VERT = 'attribute vec2 aPos; void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }';

const FRAG = `#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform sampler2D uTab;
uniform vec2 uRes, uLens;
uniform float uDpr, uScale, uTime, uPhase, uLensR, uLensK, uGrain;
uniform float uAmp, uGap, uY0, uBx, uBy, uLine;
uniform vec3 uInk, uLime, uOlive, uLime8;

const float W = 1440.0;
const float WMIN = ${WMIN.toFixed(1)};
const float WRANGE = ${(WMAX - WMIN).toFixed(1)};
const float N = ${N.toFixed(1)};

float dec(vec4 c){ return (c.r + c.g / 255.0) * WRANGE + WMIN; }
// a cúbica da marca, tabelada, com interpolação linear e período 1440
float wv(float x){
  float u = mod(x, W) / W * N;
  float i0 = floor(u);
  float f = u - i0;
  float a = dec(texture2D(uTab, vec2((mod(i0, N) + 0.5) / N, 0.5)));
  float b = dec(texture2D(uTab, vec2((mod(i0 + 1.0, N) + 0.5) / N, 0.5)));
  return mix(a, b, f);
}
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;   // px CSS, y para baixo
  float inside = 0.0;
  float ring = 0.0;
  vec2 q = p;
  if (uLensR > 0.0) {
    vec2 v = p - uLens;
    float r = length(v);
    inside = 1.0 - smoothstep(uLensR - 0.75, uLensR + 0.75, r);
    ring = 1.0 - smoothstep(0.75, 1.75, abs(r - uLensR));
    if (r > uLensR) {                      // fora: o campo é empurrado, como um objeto sob uma superfície
      q += normalize(v + 1e-4) * exp(-(r - uLensR) / (0.45 * uLensR)) * 0.1 * uLensR;
    } else {                               // dentro: ampliação no centro
      q = uLens + v * (1.0 - uLensK * (1.0 - smoothstep(0.0, uLensR, r)));
    }
  }
  vec2 d = q / uScale;                     // coordenadas de design
  float relax = uLensR > 0.0 ? smoothstep(0.5 * uLensR, 1.6 * uLensR, length(p - uLens)) : 1.0; // o campo relaxa em direção ao centro da lente, até a onda original

  // deformação: a própria onda, em três escalas e fases
  float wx = wv(d.y * 1.00 + uTime * 11.0 + 300.0);
  float wy = wv(d.x * 1.60 - uTime * 7.0);
  float wz = wv(d.x * 0.60 + d.y * 0.90 + uTime * 5.0 + 700.0);
  vec2 dw = vec2(uBx * (wx + 0.5 * wz), uBy * wy) * relax;

  float x = d.x + dw.x - uTime * 9.0 - uPhase * W;
  float yy = d.y + dw.y - uY0 - uAmp * wv(x);                       // camada da frente
  float xb = d.x + dw.x * 0.6 + 520.0 - uTime * 5.0 - uPhase * W * 0.5;
  float yb = d.y + dw.y * 0.6 - uY0 - uGap * 0.5 - uAmp * 0.8 * wv(xb); // camada de trás (mais lenta)

  float k = clamp(floor(yy / uGap + 0.5), 0.0, 6.0);
  float kb = clamp(floor(yb / uGap + 0.5), 0.0, 6.0);
  float sd = (yy - k * uGap);
  float sdb = (yb - kb * uGap);
  // distância em px CSS até a curva, pela derivada em tela (vale com a deformação)
  float gradF = max(length(vec2(dFdx(yy), dFdy(yy))), 1e-3);
  float gradB = max(length(vec2(dFdx(yb), dFdy(yb))), 1e-3);
  float dist = abs(sd) / gradF / uDpr;
  float distb = abs(sdb) / gradB / uDpr;

  float depth = k / 6.0;                                            // linhas de baixo são "mais próximas"
  float lw = uLine * mix(0.75, 1.5, depth) * 0.5;
  float line = 1.0 - smoothstep(lw - 0.6, lw + 0.6, dist);
  float lineb = (1.0 - smoothstep(0.4, 1.2, distb)) * 0.8;
  float halo = exp(-dist / 5.0) * 0.28;                             // brilho curto na própria linha
  float below = (sd > 0.0 ? 1.0 - smoothstep(0.0, 16.0, sd / gradF / uDpr) : 0.0) * 0.14; // alívio no lado de baixo

  // fora da lente: lime sobre ink, camada de trás em lime-800
  vec3 outc = uInk;
  outc = mix(outc, uLime8, lineb + halo * 0.5);
  outc = mix(outc, uLime, line * mix(0.55, 1.0, depth));
  // dentro da lente: ink sobre lime, relevo no lado de baixo de cada curva
  vec3 inc = uLime;
  inc = mix(inc, uLime8, below * 2.0);
  inc = mix(inc, uLime8, lineb * 0.55);
  inc = mix(inc, uOlive, line);

  vec3 col = mix(outc, inc, inside);
  col = mix(col, uLime, ring);
  col += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * uGrain;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

const hex = (h) => {
  const n = parseInt(h.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

export const defaults = { amp: 2.4, gap: 84, y0: 250, bx: 1.7, by: 1.25, line: 1.5, grain: 0.015, lensK: 0.12 };
export const palette = { ink: '#050505', olive: '#121404', lime: '#cbd32f', lime8: '#696d18' };

export function svgFallback(width, height) {
  const ys = [0, 1, 2, 3, 4, 5, 6].map((k) => defaults.y0 + k * defaults.gap);
  const k = 72 * defaults.amp;
  const paths = ys.map((y) => `<path d="M 0 ${y} C 360 ${y + k} 1080 ${y - k} 1440 ${y}" fill="none" stroke="${palette.lime}" stroke-opacity=".7" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`).join('');
  return `<svg viewBox="0 0 1440 900" preserveAspectRatio="xMinYMin slice" width="${width}" height="${height}" aria-hidden="true" focusable="false" style="position:absolute;inset:0;width:100%;height:100%">${paths}</svg>`;
}

export function createWaveField(canvas, options = {}) {
  const o = { ...defaults, ...options };
  const state = { lens: [0, 0], lensR: 0, phase: 0, visible: true };
  let gl = null;
  let program = null;
  let U = {};
  let lost = false;
  let supported = false;

  function init() {
    if (options.forceNoGL) return false;
    gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl || !gl.getExtension('OES_standard_derivatives')) return false;
    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    program = gl.createProgram();
    gl.attachShader(program, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, buildTable());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    U = {};
    for (const n of ['uTab', 'uRes', 'uLens', 'uDpr', 'uScale', 'uTime', 'uPhase', 'uLensR', 'uLensK', 'uGrain', 'uAmp', 'uGap', 'uY0', 'uBx', 'uBy', 'uLine', 'uInk', 'uLime', 'uOlive', 'uLime8']) U[n] = gl.getUniformLocation(program, n);
    gl.uniform1i(U.uTab, 0);
    return true;
  }

  try {
    supported = init();
  } catch (e) {
    console.error('wave-field:', e);
    supported = false;
  }

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    lost = true;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    supported = init();
  });

  const io = new IntersectionObserver(([e]) => {
    state.visible = e.isIntersecting;
  });
  io.observe(canvas);

  /** Desenha um quadro no tempo t (segundos). O host decide quando (visible, reduced motion, ticker). */
  function render(t) {
    if (!supported || lost) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    gl.uniform2f(U.uRes, w, h);
    gl.uniform2f(U.uLens, state.lens[0], state.lens[1]);
    gl.uniform1f(U.uDpr, dpr);
    gl.uniform1f(U.uScale, Math.min(canvas.clientWidth, 1440) / 1440);
    gl.uniform1f(U.uTime, t);
    gl.uniform1f(U.uPhase, state.phase);
    gl.uniform1f(U.uLensR, state.lensR);
    gl.uniform1f(U.uLensK, o.lensK);
    gl.uniform1f(U.uGrain, o.grain);
    gl.uniform1f(U.uAmp, o.amp);
    gl.uniform1f(U.uGap, o.gap);
    gl.uniform1f(U.uY0, o.y0);
    gl.uniform1f(U.uBx, o.bx);
    gl.uniform1f(U.uBy, o.by);
    gl.uniform1f(U.uLine, o.line);
    gl.uniform3fv(U.uInk, hex(palette.ink));
    gl.uniform3fv(U.uLime, hex(palette.lime));
    gl.uniform3fv(U.uOlive, hex(palette.olive));
    gl.uniform3fv(U.uLime8, hex(palette.lime8));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return true;
  }

  return {
    render,
    state,
    get supported() {
      return supported;
    },
    /** Só para medição: força o fim do trabalho da GPU (lê 1 pixel) e devolve o tempo de espera em ms. */
    finish() {
      if (!supported || lost) return 0;
      const t0 = performance.now();
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      return performance.now() - t0;
    },
    destroy() {
      io.disconnect();
      if (gl && program) gl.deleteProgram(program);
    },
  };
}
