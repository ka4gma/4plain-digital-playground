/**
 * EXPERIMENTO 02 (cópia experimental, não integrada): campo de ondas a partir da cúbica 17:3.
 *
 * Mudança de direção em relação ao Experimento 01 (linhas quase retas, deformação de poucos px):
 * as sete curvas deixam de ser a imagem e passam a ser a ESTRUTURA do campo.
 *  - Base matemática única: a cúbica da marca, periódica e C1 (inclinação 0,2 nas duas pontas), tabelada.
 *  - Campo de altura h(x, y, t) = soma de harmônicos da cúbica (frequências, ângulos e velocidades
 *    diferentes, alguns contra-propagantes) com envelope de amplitude e modulação de frequência
 *    também vindos da cúbica. As linhas são isolinhas de h: nunca se cruzam, se comprimem e se abrem.
 *  - A defasagem entre as linhas nasce do acoplamento em y (a frente de onda é inclinada).
 *  - Segunda camada (fundo) com outros harmônicos: a interferência entre camadas dá profundidade.
 *  - Espessura e intensidade sobem onde as linhas se comprimem.
 *  - Lente: dentro, a deformação cai e a onda é lida numa janela horizontal mais larga (mostra o
 *    período inteiro da cúbica, curvas bem visíveis); a borda é suave. Fora, ondas radiais saem do
 *    cursor e o campo é arrastado na direção do movimento.
 * Contrato igual ao do Experimento 01: um canvas, sem RAF próprio, DPR ≤ 1,5, `state.visible`,
 * perda de contexto tratada, `supported:false` → host mostra o SVG estático.
 */
const WAVE = { x1: 360, x2: 1080, x3: 1440, y0: 20.78, y1: 92.78, y2: -51.21, y3: 20.78 };
const N = 512;
const WMIN = -60;
const WMAX = 45;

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
uniform vec2 uRes, uLens, uVel;
uniform float uOffY, uInt, uQf, uTone;   // uTone: 0 = campo aceso (lime com halo) · 1 = tonal (hairline olive fora da lente, acende perto dela)
uniform vec4 uQ0, uQ1;        // zonas quietas (px CSS): onde há texto o campo se recolhe
uniform float uDpr, uScale, uTime, uLensR, uGrain, uFeather, uRing, uBack;
uniform vec4 uH0, uH1, uH2;   // frente: (frequência, acoplamento em y, velocidade, amplitude)
uniform vec4 uB0, uB1;        // fundo
uniform vec4 uEnv;            // (freq. do envelope, profundidade, chirp px, freq. do chirp)
uniform vec4 uLn;             // (linhas, passo px, y0, assimetria)
uniform vec4 uSt;             // (espessura, estratos, variação por compressão, halo)
uniform vec4 uLp;             // (zoom na lente, relaxamento, ondas do cursor px, arrasto)
uniform vec2 uOr;             // onda original (amplitude px, velocidade px/s): a estrutura que a lente revela
uniform vec3 uInk, uLime, uOlive, uLime8;

const float W = 1440.0;
const float WMIN = ${WMIN.toFixed(1)};
const float WRANGE = ${(WMAX - WMIN).toFixed(1)};
const float N = ${N.toFixed(1)};

float dec(vec4 c){ return (c.r + c.g / 255.0) * WRANGE + WMIN; }
float wv(float x){
  float u = mod(x, W) / W * N;
  float i0 = floor(u);
  float f = u - i0;
  float a = dec(texture2D(uTab, vec2((mod(i0, N) + 0.5) / N, 0.5)));
  float b = dec(texture2D(uTab, vec2((mod(i0 + 1.0, N) + 0.5) / N, 0.5)));
  return mix(a, b, f);
}
float S(float x){ return wv(x) / 45.0; }          // a cúbica da marca, ~[-1.2, 0.9]
float quiet(vec2 p, vec4 r, float f){
  if (r.z <= r.x) return 0.0;
  vec2 c = (r.xy + r.zw) * 0.5;
  vec2 h = (r.zw - r.xy) * 0.5;
  vec2 dd = abs(p - c) - h;
  float dist = length(max(dd, 0.0)) + min(max(dd.x, dd.y), 0.0);
  return 1.0 - smoothstep(0.0, f, dist);
}
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;     // px CSS, y para baixo
  float R = max(uLensR, 1.0);
  vec2 v = p - uLens;
  float r = length(v);
  float hasLens = uLensR > 0.0 ? 1.0 : 0.0;

  // lente: janela horizontal mais larga no centro (mostra mais da onda), suave até 1,35 R
  float zw = hasLens * (1.0 - smoothstep(0.0, 1.35 * R, r));
  vec2 q = p;
  q.x = uLens.x + v.x * mix(1.0, uLp.x, zw);
  q.y = uLens.y + v.y * mix(1.0, 1.0 + 0.45 * (uLp.x - 1.0), zw); // também comprime em y: mais linhas dentro da lente
  vec2 d = q / uScale;                                               // coordenadas de design
  d.y -= uOffY;                                                      // centraliza o campo em telas altas (mobile)
  float rd = r / uScale;
  float relax = hasLens > 0.5 ? mix(uLp.y, 1.0, smoothstep(0.3 * R, 1.55 * R, r)) : 1.0;
  float t = uTime;

  // ondas que saem do cursor + arrasto na direção do movimento
  float near = exp(-r * r / (2.0 * (1.7 * R) * (1.7 * R)));
  float rip = hasLens * uLp.z * S(rd * 1.35 - t * 95.0) * exp(-r / (2.6 * R)) * mix(0.35, 1.0, relax);
  vec2 vel = uVel / uScale;
  d.x -= hasLens * uLp.w * vel.x * 0.05 * near;
  float drag = hasLens * uLp.w * vel.y * 0.05 * near;

  // frequência e amplitude variam ao longo do campo (envelope e chirp, ambos da cúbica)
  float env = 1.0 + uEnv.y * S(d.x * uEnv.x + d.y * 0.3 + t * 7.0 + 200.0);
  float xc = d.x + uEnv.z * S(d.x * uEnv.w + d.y * 0.5 - t * 9.0);

  // camada da frente: três harmônicos da cúbica, um deles contra-propagante
  float hf = uH0.w * S(xc * uH0.x + d.y * uH0.y - t * uH0.z)
           + uH1.w * S(xc * uH1.x - d.y * uH1.y - t * uH1.z + 480.0)
           + uH2.w * S(xc * uH2.x + d.y * uH2.y + t * uH2.z + 960.0);
  // a cúbica original (período 1440) é a estrutura de base em todo o campo; os harmônicos a escondem
  // fora da lente e relaxam dentro dela, onde a forma original reaparece inteira
  float ho = uOr.x * S(d.x - t * uOr.y);
  float yy = d.y - uLn.z - ho - env * hf * relax - rip - drag;
  // camada de fundo: outros harmônicos, deslocada meio passo
  float hb = uB0.w * S(xc * uB0.x + d.y * uB0.y - t * uB0.z + 300.0)
           + uB1.w * S(xc * uB1.x - d.y * uB1.y - t * uB1.z + 1100.0);
  float hob = 0.85 * uOr.x * S(d.x + 480.0 - t * uOr.y);
  float yb = d.y - uLn.z - 0.5 * uLn.y - hob - env * hb * relax - rip * 0.6 - drag;

  float gap = uLn.y;
  float asym = uLn.w;
  float u = yy / gap;
  float lvl = u + asym * 0.22 * sin(2.1 * u);                       // espaçamento irregular (assimetria)
  float dl = 1.0 + asym * 0.462 * cos(2.1 * u);
  float k = clamp(floor(lvl + 0.5), 0.0, uLn.x - 1.0);
  float sd = (lvl - k) * gap / max(dl, 0.3);
  float ub = yb / gap;
  float lvlb = ub + asym * 0.22 * sin(2.1 * ub + 1.0);
  float kb = clamp(floor(lvlb + 0.5), 0.0, uLn.x - 1.0);
  float sdb = (lvlb - kb) * gap;

  float gF = max(length(vec2(dFdx(yy), dFdy(yy))), 1e-3);
  float gB = max(length(vec2(dFdx(yb), dFdy(yb))), 1e-3);
  float dist = abs(sd) / gF / uDpr;
  float distb = abs(sdb) / gB / uDpr;
  float comp = smoothstep(1.0, 2.6, gF * uScale * uDpr);            // linhas comprimidas ficam mais fortes
  float depth = k / max(uLn.x - 1.0, 1.0);

  // tonal: longe da lente a linha é hairline de 1 px, sem halo; o campo "acorda" ao se aproximar da lente
  float wake = hasLens * exp(-max(r - R, 0.0) / (0.55 * R));
  float dim = uTone * (1.0 - wake);
  float lw = uSt.x * mix(0.7, 1.45, depth) * (1.0 + uSt.z * comp) * 0.5;
  lw = mix(lw, 0.5, dim);
  float line = 1.0 - smoothstep(lw - 0.6, lw + 0.6, dist);
  float lineb = (1.0 - smoothstep(0.35, 1.2, distb)) * uBack * (1.0 - 0.5 * dim);
  float halo = exp(-dist / 6.0) * uSt.w * (1.0 - dim);
  float strata = 0.5 + 0.5 * cos(6.28318 * lvl);                    // estratos entre as linhas

  float inside = hasLens * (1.0 - smoothstep(R - uFeather, R + uFeather, r));
  float lineI = mix(1.0, 1.35, inside);

  vec3 outc = uInk;
  outc = mix(outc, uOlive, strata * uSt.y * (1.0 - dim));
  outc = mix(outc, uLime8, clamp(lineb + halo * 0.6, 0.0, 1.0));
  vec3 lc = mix(uLime, uLime8, dim);
  outc = mix(outc, lc, line * mix(0.5, 1.0, depth) * mix(0.8, 1.0, comp));
  float qz = max(quiet(p, uQ0, uQf), quiet(p, uQ1, uQf));
  outc = mix(uInk, outc, uInt * (1.0 - 0.92 * qz));                                       // intensidade global do campo fora da lente
  vec3 inc = uLime;
  inc = mix(inc, uLime8, strata * uSt.y * 0.55);
  inc = mix(inc, uLime8, lineb * 0.7);
  inc = mix(inc, uOlive, clamp(line * lineI, 0.0, 1.0));

  vec3 col = mix(outc, inc, inside);
  float ring = hasLens * (1.0 - smoothstep(0.75, 2.2, abs(r - R))) * uRing;
  col = mix(col, uLime, ring);
  col += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * uGrain;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

const hex = (h) => {
  const n = parseInt(h.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

export const palette = { ink: '#050505', olive: '#121404', lime: '#cbd32f', lime8: '#696d18' };

/** Três direções. H = (frequência em ciclos da cúbica por 1440, acoplamento em y, velocidade px/s, amplitude px). */
export const presets = {
  A: {
    name: 'A · amplas e fluidas',
    h0: [1.0, 0.35, 55, 105], h1: [1.75, 0.5, 75, 48], h2: [0.55, 0.2, 40, 70], b0: [1.3, 0.4, 40, 78], b1: [2.1, 0.3, 50, 34],
    env: [0.5, 0.35, 70, 0.8], or: [90, 6], ln: [7, 84, 215, 0], st: [1.6, 0.0, 0.6, 0.3], lp: [3.2, 0.2, 22, 0.8], back: 0.7, feather: 14, ring: 0.35, grain: 0.015,
  },
  B: {
    name: 'B · densas, interferência e profundidade',
    h0: [1.5, 0.55, 74, 76], h1: [2.7, 0.8, 92, 38], h2: [0.9, 0.4, 48, 52], b0: [1.9, 0.6, 56, 68], b1: [3.3, 0.5, 66, 30],
    env: [0.7, 0.5, 60, 1.1], or: [70, 8], ln: [10, 58, 175, 0], st: [1.3, 0.55, 0.9, 0.3], lp: [3.6, 0.15, 26, 1.0], back: 0.9, feather: 14, ring: 0.35, grain: 0.015,
  },
  C: {
    name: 'C · assimétricas, fluxo experimental',
    h0: [1.2, 0.9, 62, 112], h1: [2.4, 0.9, 80, 52], h2: [0.7, 0.1, 52, 82], b0: [1.0, 0.8, 42, 86], b1: [2.0, 0.7, 58, 40],
    env: [0.6, 0.6, 120, 1.1], or: [100, 5], ln: [7, 92, 205, 1.0], st: [1.5, 0.25, 0.9, 0.3], lp: [3.0, 0.22, 30, 1.3], back: 0.8, feather: 14, ring: 0.35, grain: 0.015,
  },
};

/** Direção escolhida: A com um pouco da assimetria de C (personalidade sem perder legibilidade). */
presets.D = {
  ...presets.A,
  name: 'D · A refinada (escolhida)',
  feather: 7,
  ring: 0.45,
  ln: [7, 86, 212, 0.3],
  st: [1.6, 0.0, 0.8, 0.3],
  lp: [3.2, 0.2, 24, 0.9],
};

export function svgFallback() {
  const ys = [0, 1, 2, 3, 4, 5, 6].map((k) => 250 + k * 84);
  const k = 72 * 2.4;
  const paths = ys.map((y) => `<path d="M 0 ${y} C 360 ${y + k} 1080 ${y - k} 1440 ${y}" fill="none" stroke="${palette.lime}" stroke-opacity=".7" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`).join('');
  return `<svg viewBox="0 0 1440 900" preserveAspectRatio="xMinYMin slice" aria-hidden="true" focusable="false" style="position:absolute;inset:0;width:100%;height:100%">${paths}</svg>`;
}

export function createWaveField2(canvas, preset = presets.A, options = {}) {
  const o = { ...preset };
  const state = { lens: [0, 0], vel: [0, 0], lensR: 0, visible: true, intensity: 1, tone: 0, quiet: [[0, 0, 0, 0], [0, 0, 0, 0]], quietFeather: 60 };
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
    for (const n of ['uTab', 'uRes', 'uLens', 'uVel', 'uOffY', 'uInt', 'uQf', 'uTone', 'uQ0', 'uQ1', 'uDpr', 'uScale', 'uTime', 'uLensR', 'uGrain', 'uFeather', 'uRing', 'uBack', 'uH0', 'uH1', 'uH2', 'uB0', 'uB1', 'uEnv', 'uLn', 'uSt', 'uLp', 'uOr', 'uInk', 'uLime', 'uOlive', 'uLime8']) U[n] = gl.getUniformLocation(program, n);
    gl.uniform1i(U.uTab, 0);
    return true;
  }
  try {
    supported = init();
  } catch (e) {
    console.error('wave-field2:', e);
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
    gl.uniform2f(U.uVel, state.vel[0], state.vel[1]);
    gl.uniform1f(U.uDpr, dpr);
    // largura de design: 1440 no desktop; em telas estreitas mostra só ~820 (a onda continua legível) e centraliza em y
    const designW = canvas.clientWidth < 700 ? 820 : 1440;
    const scale = Math.min(canvas.clientWidth, designW) / designW;
    gl.uniform1f(U.uScale, scale);
    gl.uniform1f(U.uOffY, Math.max(0, (canvas.clientHeight / scale - 900) / 2));
    gl.uniform1f(U.uTime, t);
    gl.uniform1f(U.uLensR, state.lensR);
    gl.uniform1f(U.uGrain, o.grain);
    gl.uniform1f(U.uFeather, o.feather);
    gl.uniform1f(U.uRing, o.ring);
    gl.uniform1f(U.uBack, o.back);
    gl.uniform1f(U.uInt, state.intensity);
    gl.uniform1f(U.uQf, state.quietFeather);
    gl.uniform1f(U.uTone, state.tone);
    gl.uniform4fv(U.uQ0, state.quiet[0]);
    gl.uniform4fv(U.uQ1, state.quiet[1]);
    gl.uniform4fv(U.uH0, o.h0);
    gl.uniform4fv(U.uH1, o.h1);
    gl.uniform4fv(U.uH2, o.h2);
    gl.uniform4fv(U.uB0, o.b0);
    gl.uniform4fv(U.uB1, o.b1);
    gl.uniform4fv(U.uEnv, o.env);
    gl.uniform4fv(U.uLn, o.ln);
    gl.uniform4fv(U.uSt, o.st);
    gl.uniform4fv(U.uLp, o.lp);
    gl.uniform2fv(U.uOr, o.or);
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
    options: o,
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
