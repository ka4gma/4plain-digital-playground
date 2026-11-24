'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { works, type WorkSlug } from '@/data/works';
import { coverRadius } from '@/features/lens/engine/clip';
import { useMotion } from '@/motion/motion-context';

/** Diâmetro da lente em cada obra (Figma: Eixo 400, Bicho 420, Personal 400, Bio 360; reduzido em 25 % a pedido do usuário). */
const DETAIL_LENS: Record<WorkSlug, number> = { 'metodo-eixo': 300, 'bicho-de-casa': 315, 'personal-trainer': 300, 'bio-4plain': 270 };
const OPEN_S = 1;
const CLOSE_S = 0.7;
const FADE_S = 0.2;

const isSlug = (v: string | undefined): v is WorkSlug => works.some((w) => w.slug === v);

/**
 * Liga o índice às obras: hover/foco ativa o mock na lente, clique abre a obra em círculo (clip-path a partir do clique),
 * "Próximo" troca de obra, "Trabalhos"/Esc volta. Tudo imperativo (atributos e clip-path): nenhum estado React por quadro.
 * Sem JS ou com movimento reduzido: sem animação (troca imediata) e sem JS as obras ficam empilhadas abaixo do índice.
 */
export function WorksController({ sectionId }: { sectionId: string }) {
  const motion = useMotion();
  const motionRef = useRef(motion);
  useEffect(() => {
    motionRef.current = motion;
  });
  const { ready, reducedMotion } = motion;

  useEffect(() => {
    if (!ready) return;
    const section = document.getElementById(sectionId);
    const indexWrap = section?.querySelector<HTMLElement>('[data-works-index]');
    const detailWrap = section?.querySelector<HTMLElement>('[data-works-detail]');
    const indexRoot = indexWrap?.querySelector<HTMLElement>('[data-reveal-scope="works"]');
    const detailRoot = detailWrap?.querySelector<HTMLElement>('[data-reveal-scope="work-detail"]');
    if (!section || !indexWrap || !detailWrap || !indexRoot || !detailRoot) return;

    const html = document.documentElement;
    let current: WorkSlug | null = null;
    let busy = false;
    let origin = { x: 0, y: 0 };
    let tween: gsap.core.Tween | null = null;
    let disposed = false;

    section.dataset.works = 'on';
    detailWrap.inert = true;

    const setActive = (slug: string) => {
      if (indexRoot.dataset.active !== slug) indexRoot.dataset.active = slug;
    };
    const rowOf = (t: EventTarget | null) => (t instanceof Element ? t.closest<HTMLElement>('[data-work-row]') : null);

    const onMove = (e: PointerEvent) => setActive(rowOf(e.target)?.dataset.slug ?? '');
    const onLeave = () => setActive('');
    const onFocusIn = (e: FocusEvent) => setActive(rowOf(e.target)?.dataset.slug ?? '');
    const onFocusOut = () => setActive('');

    const lock = (on: boolean) => {
      html.style.overflow = on ? 'hidden' : '';
      const l = motionRef.current.lenis;
      if (on) l?.stop();
      else l?.start();
    };

    const circle = (r: number) => `circle(${r.toFixed(1)}px at ${origin.x.toFixed(1)}px ${origin.y.toFixed(1)}px)`;
    const sectionBox = () => ({ w: section.clientWidth, h: section.clientHeight });
    const focusTitle = (slug: WorkSlug) => detailWrap.querySelector<HTMLElement>(`#obra-${slug}-titulo`)?.focus({ preventScroll: true });

    const show = (slug: WorkSlug) => {
      section.dataset.open = slug;
      detailRoot.dataset.lensD = String(DETAIL_LENS[slug]);
      const m = detailWrap.querySelector<HTMLElement>(`#obra-${slug}`);
      if (m) m.scrollTop = 0;
    };

    const open = (slug: WorkSlug, clientX: number, clientY: number, from: HTMLElement) => {
      if (busy || current) return;
      busy = true;
      current = slug;
      const before = section.getBoundingClientRect();
      const er = from.getBoundingClientRect();
      const cx = clientX || er.left + er.width / 2;
      const cy = clientY || er.top + er.height / 2;
      origin = { x: cx - before.left, y: cy - before.top };
      show(slug);
      detailWrap.inert = false;
      motionRef.current.scrollTo(section, { immediate: true });
      lock(true);
      const { w, h } = sectionBox();
      const R = coverRadius(origin.x, origin.y, w, h) + 4;
      const done = () => {
        detailWrap.style.clipPath = '';
        indexWrap.inert = true;
        indexWrap.style.visibility = 'hidden';
        focusTitle(slug);
        busy = false;
      };
      if (reducedMotion) {
        done();
        return;
      }
      section.setAttribute('aria-busy', 'true');
      detailWrap.style.clipPath = circle(0);
      tween = gsap.to(
        { r: 0 },
        {
          r: R,
          duration: OPEN_S,
          ease: 'power3.inOut',
          onUpdate() {
            detailWrap.style.clipPath = circle((this.targets()[0] as { r: number }).r);
          },
          onComplete() {
            section.removeAttribute('aria-busy');
            done();
          },
        },
      );
    };

    const close = () => {
      if (busy || !current) return;
      busy = true;
      const slug = current;
      indexWrap.style.visibility = '';
      indexWrap.inert = false;
      const { w, h } = sectionBox();
      const R = coverRadius(origin.x, origin.y, w, h) + 4;
      const done = () => {
        delete section.dataset.open;
        detailWrap.inert = true;
        detailWrap.style.clipPath = '';
        lock(false);
        current = null;
        busy = false;
        indexWrap.querySelector<HTMLElement>(`[data-work-link][data-slug="${slug}"]`)?.focus({ preventScroll: true });
      };
      if (reducedMotion) {
        done();
        return;
      }
      section.setAttribute('aria-busy', 'true');
      detailWrap.style.clipPath = circle(R);
      tween = gsap.to(
        { r: R },
        {
          r: 0,
          duration: CLOSE_S,
          ease: 'power3.inOut',
          onUpdate() {
            detailWrap.style.clipPath = circle((this.targets()[0] as { r: number }).r);
          },
          onComplete() {
            section.removeAttribute('aria-busy');
            done();
          },
        },
      );
    };

    const goNext = (slug: WorkSlug) => {
      if (busy || !current) return;
      const swap = () => {
        current = slug;
        show(slug);
        focusTitle(slug);
      };
      if (reducedMotion) {
        swap();
        return;
      }
      busy = true;
      tween = gsap.to(detailWrap, {
        opacity: 0,
        duration: FADE_S,
        ease: 'power2.out',
        onComplete() {
          swap();
          tween = gsap.to(detailWrap, {
            opacity: 1,
            duration: FADE_S,
            ease: 'power2.out',
            onComplete() {
              detailWrap.style.opacity = '';
              busy = false;
            },
          });
        },
      });
    };

    const onClick = (e: MouseEvent) => {
      const t = e.target instanceof Element ? e.target : null;
      const link = t?.closest<HTMLElement>('[data-work-link]');
      if (link && indexWrap.contains(link) && isSlug(link.dataset.slug)) {
        e.preventDefault();
        open(link.dataset.slug, e.clientX, e.clientY, link);
        return;
      }
      if (t?.closest('[data-works-back]')) {
        close();
        return;
      }
      const next = t?.closest<HTMLElement>('[data-works-next]')?.dataset.worksNext;
      if (isSlug(next)) goNext(next);
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && current) close();
    };

    indexRoot.addEventListener('pointermove', onMove, { passive: true });
    indexRoot.addEventListener('pointerleave', onLeave, { passive: true });
    indexRoot.addEventListener('focusin', onFocusIn);
    indexRoot.addEventListener('focusout', onFocusOut);
    section.addEventListener('click', onClick);
    window.addEventListener('keydown', onKey);

    return () => {
      disposed = true;
      void disposed;
      tween?.kill();
      indexRoot.removeEventListener('pointermove', onMove);
      indexRoot.removeEventListener('pointerleave', onLeave);
      indexRoot.removeEventListener('focusin', onFocusIn);
      indexRoot.removeEventListener('focusout', onFocusOut);
      section.removeEventListener('click', onClick);
      window.removeEventListener('keydown', onKey);
      if (current) lock(false);
      delete section.dataset.works;
      delete section.dataset.open;
      section.removeAttribute('aria-busy');
      detailWrap.inert = false;
      detailWrap.style.clipPath = '';
      detailWrap.style.opacity = '';
      indexWrap.inert = false;
      indexWrap.style.visibility = '';
    };
  }, [ready, reducedMotion, sectionId]);

  return null;
}
