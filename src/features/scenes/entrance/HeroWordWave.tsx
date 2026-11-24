'use client';

import { useEffect } from 'react';
import { useMotion } from '@/motion/motion-context';

/** Largura da onda (fração da largura da palavra), amplitude (fração da altura da caixa) e passos do contorno. */
const LAMBDA = 0.5;
const AMP = 0.24;
const STEPS = 56;
const ENTER_S = 1.7;
const TAU = Math.PI * 2;

/**
 * Frente de onda: tudo abaixo da curva aparece. `f` = 0 (palavra inteira) a 1 (nada); a curva sobe/desce com `f` e o desenho da onda anda com `phase`.
 * Em f = 0 a curva fica toda acima da caixa (nada recortado); em f = 1 fica toda abaixo.
 */
export function waveFront(f: number, phase: number): string {
  const front = -AMP + f * (1 + 2 * AMP);
  const pts: string[] = [];
  for (let i = 0; i <= STEPS; i += 1) {
    const x = i / STEPS;
    const y = front + AMP * Math.sin(TAU * (x / LAMBDA) + phase);
    pts.push(`${(x * 102 - 1).toFixed(2)}% ${(y * 100).toFixed(2)}%`);
  }
  return `polygon(${pts.join(', ')}, 101% 140%, -1% 140%)`;
}

const ease = (p: number) => 1 - Math.pow(1 - p, 3);

/**
 * Motion da palavra 4PLAIN do Hero (só `clip-path`, nas duas camadas): entra como ondas subindo (depois do preloader) e, ao rolar,
 * some como ondas descendo. Movimento reduzido e sem JS: a palavra fica inteira. Roda no gsap.ticker; sem ticker quando parada.
 */
export function HeroWordWave() {
  const { ready, reducedMotion, onTick } = useMotion();

  useEffect(() => {
    if (!ready || reducedMotion) return;
    const q = new URLSearchParams(window.location.search);
    if (q.get('capture') !== null || q.get('hw') === '0') return;
    const words = Array.from(document.querySelectorAll<HTMLElement>('#topo [data-lens-target="word"], #topo [data-wave-word], #topo [data-hero-desc]'));
    if (words.length === 0) return;
    const html = document.documentElement;

    let started = false;
    let t0 = 0;
    let last = '';
    const apply = (value: string) => {
      if (value === last) return;
      last = value;
      for (const w of words) w.style.clipPath = value;
    };

    // fica escondida até o preloader abrir a íris (o preloader cobre a tela até lá)
    const preloading = html.dataset.preloader === 'loading';
    apply(preloading ? waveFront(1, 0) : '');
    if (!preloading) started = true;
    if (!preloading) t0 = performance.now();

    const exitFront = () => {
      const s = Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * 0.85)));
      return { s, phase: s * TAU * 1.5 };
    };

    const off = onTick(() => {
      if (!started) {
        if (html.dataset.preloader === 'done' || document.querySelector('[data-pl-root][data-phase="exit"]')) {
          started = true;
          t0 = performance.now() + 350; // entra logo depois da onda do preloader começar a subir
        } else return;
      }
      const p = Math.min(1, Math.max(0, (performance.now() - t0) / 1000 / ENTER_S));
      const e = ease(p);
      const { s, phase: exitPhase } = exitFront();
      const f = Math.max(1 - e, s);
      if (f <= 0.001) {
        apply('');
        return;
      }
      // na entrada a onda corre para a direita enquanto sobe; na saída o desenho acompanha a rolagem
      const phase = s > 1 - e ? exitPhase : -(e * TAU * 1.25);
      apply(waveFront(f, phase));
    });

    return () => {
      off();
      for (const w of words) w.style.clipPath = '';
    };
  }, [ready, reducedMotion, onTick]);

  return null;
}
