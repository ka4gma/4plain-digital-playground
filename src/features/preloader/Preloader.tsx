'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { preloader } from '@/data/content.pt-br';
import { motionTokens } from '@/motion/tokens.generated';
import { useMotion } from '@/motion/motion-context';
import { bandClip, dropClip, dropFront, riseClip, riseFront } from '@/features/scenes/entrance/wave-shape';
import { combineProgress, stepShown, type LoadSnapshot } from './progress';
import styles from './preloader.module.css';

/** Limite de espera: passado isso a onda sobe até o topo mesmo que algo ainda carregue (docs/03-MOTION §6.1). */
const LIMIT_MS = 4000;
/** Velocidade com que o desenho da onda corre (rad/s). */
const WAVE_SPEED = 3.2;

function snapshot(): LoadSnapshot {
  const faces = Array.from(document.fonts);
  // Imagens `loading="lazy"` (Works, fora da dobra) só carregam perto da rolagem: esperar por elas travava o preloader até o limite de 4 s.
  const images = Array.from(document.images).filter((i) => i.loading !== 'lazy');
  return {
    fonts: { done: faces.filter((f) => f.status === 'loaded' || f.status === 'error').length, total: faces.length },
    images: { done: images.filter((i) => i.complete).length, total: images.length },
    loaded: document.readyState === 'complete',
  };
}

/**
 * Preloader: no lugar do contador, uma onda lime sobe pela tela escura no ritmo do carregamento real (fontes, imagens, `load`). Ao chegar ao topo a tela
 * inteira é lime (a cor do Hero) e uma segunda onda a levanta por cima, mostrando o site. O estado inicial é CSS puro, no HTML do servidor (tela
 * escura, água embaixo); sem JS o CSS o esconde (noscript) e, se o JS não chegar, um failsafe de CSS o esconde em 6,5 s. `?preloader=0`, `?debug`
 * e `?capture` o pulam. Movimento reduzido: sem ondas, só um fade de 200 ms. O texto de status fica só para leitores de tela.
 */
export function Preloader() {
  const rootRef = useRef<HTMLDivElement>(null);
  const lidRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const crestRef = useRef<HTMLDivElement>(null);
  const crest2Ref = useRef<HTMLDivElement>(null);
  const motion = useMotion();
  const motionRef = useRef(motion);
  useEffect(() => {
    motionRef.current = motion;
  });

  useEffect(() => {
    const root = rootRef.current;
    const lid = lidRef.current;
    const fill = fillRef.current;
    const crest = crestRef.current;
    const crest2 = crest2Ref.current;
    if (!root || !lid || !fill || !crest || !crest2) return;

    const html = document.documentElement;
    const params = new URLSearchParams(window.location.search);
    const skip = params.get('preloader') === '0' || params.has('debug') || params.has('capture');
    const finish = () => {
      html.dataset.preloader = 'done';
      html.style.removeProperty('overflow');
      root.hidden = true;
    };
    if (skip) {
      finish();
      return;
    }

    html.dataset.preloader = 'loading';
    html.style.overflow = 'hidden';
    motionRef.current.lenis?.stop();

    let shown = 0;
    let last = performance.now();
    const t0 = last;
    let finishing = false;
    let tl: gsap.core.Timeline | null = null;
    let disposed = false;

    // Carrega de verdade todas as faces declaradas (inclusive as ainda sem uso): o progresso mede o que o usuário vai usar.
    const loads = Array.from(document.fonts).map((f) => f.load().catch(() => undefined));
    void Promise.all(loads);

    const phaseAt = () => ((performance.now() - t0) / 1000) * WAVE_SPEED;

    /** A água sobe: `level` 0..1 (0 = nada, 1 = tela cheia). */
    const paintRise = (level: number) => {
      const f = 1 - level;
      const phase = phaseAt();
      fill.style.clipPath = f <= 0.0005 ? 'none' : riseClip(f, phase);
      crest.style.clipPath = bandClip(riseFront(f), phase);
      crest.style.visibility = f <= 0.0005 ? 'hidden' : 'visible';
    };

    const endIntro = () => {
      if (disposed) return;
      motionRef.current.lenis?.start();
      finish();
    };

    const runOut = () => {
      if (finishing) return;
      finishing = true;
      removeTick();
      if (motionRef.current.reducedMotion) {
        fill.style.clipPath = 'none';
        tl = gsap.timeline({ onComplete: endIntro });
        tl.to(root, { opacity: 0, duration: motionTokens.duration.micro / 1000, ease: 'none' }, 0.15);
        return;
      }
      paintRise(1);
      // a segunda onda levanta a tampa lime (e a escura por baixo) por cima, mostrando o site
      root.dataset.phase = 'exit';
      crest2.style.visibility = 'visible';
      const g = { v: 0 };
      tl = gsap.timeline({ onComplete: endIntro });
      tl.to(g, {
        v: 1,
        duration: motionTokens.duration.scene / 1000,
        ease: 'expo.inOut',
        onUpdate: () => {
          const phase = phaseAt();
          lid.style.clipPath = dropClip(g.v, phase);
          crest2.style.clipPath = bandClip(dropFront(g.v), phase);
        },
      });
    };

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.25, (now - last) / 1000);
      last = now;
      const forced = now - t0 > LIMIT_MS;
      const target = forced ? 1 : combineProgress(snapshot());
      shown = motionRef.current.reducedMotion ? target : stepShown(shown, target, dt);
      if (!motionRef.current.reducedMotion) paintRise(Math.min(1, shown));
      if (shown >= 0.995 && target >= 1) runOut();
    };
    const removeTick = () => gsap.ticker.remove(tick);
    gsap.ticker.add(tick);

    return () => {
      disposed = true;
      removeTick();
      tl?.kill();
      html.style.removeProperty('overflow');
      motionRef.current.lenis?.start();
    };
  }, []);

  return (
    <>
      <noscript>
        <style>{'[data-pl-root]{display:none}'}</style>
      </noscript>
      <div ref={rootRef} className={styles.root} data-pl-root role="status" aria-live="polite">
        <div ref={lidRef} className={styles.lid} aria-hidden="true">
          <div ref={fillRef} className={styles.fill} style={{ clipPath: riseClip(1, 0) }} />
          <div ref={crestRef} className={styles.crest} style={{ clipPath: bandClip(riseFront(1), 0) }} />
        </div>
        <div ref={crest2Ref} className={styles.crest2} style={{ clipPath: bandClip(dropFront(0), 0) }} aria-hidden="true" />
        <p className={styles.status} data-pl-status>
          {preloader.status.text}
        </p>
      </div>
    </>
  );
}
