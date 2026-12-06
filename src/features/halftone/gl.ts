/** Shaders e utilitários WebGL do meio-tom (compartilhados pelo Hero e pela textura da página). */
/** Cobertura do fundo (fora das letras): pontos menores que os da fonte, mesma malha e mesmo alcance. */
export const BG_COV = 0.22;
/** Textura de fundo (sempre visível, em loop): cor dos pontos (cinza sobre #050505) e quanto do raio máximo eles usam. */
export const AMB_RGB: [number, number, number] = [0.24, 0.24, 0.24];
export const AMB_AMP = 0.72;
/** Tempo fixo da textura quando não há loop (movimento reduzido, capturas). */
export const AMB_STILL_T = 1.7;

/*
 * Todo o cálculo por ponto (distância à lente, raio, empurrão, pulsar) roda no vertex shader: a CPU só sobe uniforms.
 * Medido: o mesmo desenho com arcos do Canvas 2D custava ~1 ms por quadro (~4–5 ms com CPU 4×) e derrubava o governador.
 */
export const VERT = `
attribute vec4 aP;
uniform vec2 uLens;
uniform vec4 uA;      // raio da lente, alcance, vx, vy
uniform vec4 uB;      // fase do pulsar, inchar, empurrar, raio máximo do ponto
uniform vec4 uC;      // modo (1 = textura de fundo), tempo (s), amplitude
uniform vec2 uArea;
uniform vec2 uSize;
uniform float uDpr;
varying float vR;
varying float vS;
void main() {
  vec2 d = aP.xy - uLens;
  float dist = length(d);
  float t = clamp((dist - uA.x) / (uA.y - uA.x), 0.0, 1.0);
  float k = 1.0 - t * t * (3.0 - 2.0 * t);
  float r;
  bool ok;
  vec2 pos;
  if (uC.x > 1.5) {
    // textura da página: as mesmas ondas lentas, mais (a) entrada em diagonal (uB.x = progresso 0..1), (b) deriva com a rolagem (uC.w = scrollY),
    // (c) uma faixa de brilho que atravessa a página na diagonal e (d) o cursor: perto dele os pontos incham e se afastam (uLens, uA, uB.y, uB.z).
    vec2 p = aP.xy;
    float tt = uC.y;
    float sy = p.y + uC.w * 0.12;
    float f = 0.5 + 0.5 * (0.6 * sin(p.x * 0.0072 + tt * 0.8) * sin(sy * 0.0105 - tt * 0.6) + 0.4 * sin((p.x * 0.55 + sy) * 0.0049 + tt * 0.45));
    float glyph = step(${(BG_COV + 0.02).toFixed(2)}, aP.z);
    float along = p.x * 0.6 + p.y * 0.8;
    float span = uSize.x * 0.6 + uSize.y * 0.8 + 1100.0;
    float bd = (along - (mod(tt * 150.0, span) - 400.0)) / 170.0;
    float band = exp(-bd * bd);
    float ig = clamp(uB.x * 2.0 - (p.x / uSize.x * 0.6 + p.y / uSize.y * 0.4), 0.0, 1.0);
    ig = ig * ig * (3.0 - 2.0 * ig);
    r = uB.w * uC.z * (0.32 + 0.68 * f * f) * (1.0 + 0.5 * band) * (1.0 + k) * ig * (1.0 - glyph);
    r = min(r, uB.w * 1.15);
    ok = r >= 0.45;
    pos = uLens + d * (1.0 + uB.y * k) + uA.zw * uB.z * k;
  } else if (uC.x > 0.5) {
    // textura: ondas lentas (soma de senoides, periódicas) modulam o raio de cada ponto; some onde a lente toma conta
    vec2 p = aP.xy;
    float tt = uC.y;
    float f = 0.5 + 0.5 * (0.6 * sin(p.x * 0.0072 + tt * 0.8) * sin(p.y * 0.0105 - tt * 0.6) + 0.4 * sin((p.x * 0.55 + p.y) * 0.0049 + tt * 0.45));
    float glyph = step(${(BG_COV + 0.02).toFixed(2)}, aP.z);
    r = uB.w * uC.z * (0.32 + 0.68 * f * f) * (1.0 - k) * (1.0 - glyph);
    ok = r >= 0.45;
    pos = aP.xy;
  } else {
    float sh = abs(fract(aP.w + uB.x) - 0.5) * 2.0;
    r = uB.w * sqrt(aP.z) * k * (1.15 - 0.15 * k) * (1.0 - 0.14 * sh);
    ok = dist >= uA.x * 0.9 && dist <= uA.y && k > 0.003 && r >= 0.5;
    pos = uLens + d * (1.0 + uB.y * k) + uA.zw * uB.z * k;
  }
  vec2 l = pos - uArea;
  gl_Position = ok ? vec4(l.x / uSize.x * 2.0 - 1.0, 1.0 - l.y / uSize.y * 2.0, 0.0, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
  vR = r * uDpr;
  vS = 2.0 * vR + 2.0;
  gl_PointSize = ok ? vS : 0.0;
}`;

export const FRAG = `
precision mediump float;
uniform vec3 uColor;
varying float vR;
varying float vS;
void main() {
  float d = length(gl_PointCoord - 0.5) * vS;
  float a = 1.0 - smoothstep(vR - 0.5, vR + 0.5, d);
  gl_FragColor = vec4(uColor * a, a);
}`;

export const parseColor = (css: string): [number, number, number] => {
  // o minificador do CSS reescreve rgb() como #rrggbb nas custom properties
  const h = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(css.trim());
  if (h) return [parseInt(h[1] ?? '0', 16) / 255, parseInt(h[2] ?? '0', 16) / 255, parseInt(h[3] ?? '0', 16) / 255];
  const m =/rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/.exec(css);
  return m ? [Number(m[1]) / 255, Number(m[2]) / 255, Number(m[3]) / 255] : [0.796, 0.827, 0.184];
};

export interface Gpu {
  gl: WebGLRenderingContext;
  prog: WebGLProgram;
  buf: WebGLBuffer;
  u: Record<string, WebGLUniformLocation | null>;
}

export function initGpu(gl: WebGLRenderingContext): Gpu | null {
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };
  const vs = sh(gl.VERTEX_SHADER, VERT);
  const fs = sh(gl.FRAGMENT_SHADER, FRAG);
  const prog = gl.createProgram();
  const buf = gl.createBuffer();
  if (!vs || !fs || !prog || !buf) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  const u: Record<string, WebGLUniformLocation | null> = {};
  for (const n of ['uLens', 'uA', 'uB', 'uC', 'uArea', 'uSize', 'uDpr', 'uColor']) u[n] = gl.getUniformLocation(prog, n);
  gl.disable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);
  return { gl, prog, buf, u };
}

