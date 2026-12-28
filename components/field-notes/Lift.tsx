'use client';

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { hand } from '@/lib/hand-font';
import PrintBack from './Back';

// Hold something stuck on the paper and it comes off the page, into your
// hands: it follows the pointer a little, turns over when dragged, and goes
// back to its spot when put back.

const HOLD = 420; // ms of holding before it comes off
const SLOP = 8; // px a finger may wander before it counts as a scroll
const LIFT = 560; // ms to come up
const DROP = 460; // ms to go back

type Kind = 'print' | 'cutout' | 'postit';
type Held = {
  el: HTMLElement;
  kind: Kind;
  w: number;
  h: number;
  tilt: number;
  shape?: string;
  note?: string;
  /** Under clear sticky plastic, which comes off with it. */
  plastic: boolean;
  /** Its own way of having been glued down. */
  seed: number;
  /** The sheet's paper textures, which the copy needs away from the sheet. */
  paper: Record<string, string>;
};

/** A repeatable random sequence, so each thing is always worn its own way. */
const random = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Patches with torn, fibrous edges, as an image to mask with. */
const tears = (spots: number[][], seed: number) => {
  if (!spots.length) return 'none';
  const shapes = spots.map(([x, y, rx, ry]) => `<ellipse cx='${x}' cy='${y}' rx='${rx}' ry='${ry}'/>`).join('');
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'>` +
    `<filter id='t' x='-20%' y='-20%' width='140%' height='140%'>` +
    `<feTurbulence type='fractalNoise' baseFrequency='.18' numOctaves='4' seed='${seed}'/>` +
    `<feDisplacementMap in='SourceGraphic' scale='9'/></filter>` +
    `<g filter='url(#t)'>${shapes}</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 0 0 / 100% 100% no-repeat`;
};

/** Where the glue was dabbed on, how its stains dried and what tore away. */
const gluing = (seed: number) => {
  const r = random(seed);
  const at = (lo: number, hi: number) => lo + r() * (hi - lo);
  // Corners first, as people do, sometimes one in the middle too.
  const dabs: [number, number][] = [
    [at(12, 30), at(12, 30)],
    [at(70, 88), at(12, 30)],
    [at(70, 88), at(70, 88)],
    [at(12, 30), at(70, 88)],
  ].filter(() => r() > 0.15) as [number, number][];
  if (r() > 0.45) dabs.push([at(40, 60), at(38, 62)]);
  const blob = ([x, y]: [number, number], k: number) =>
    `radial-gradient(ellipse ${at(9, 17) * k}% ${at(8, 15) * k}% at ${x}% ${y}%, #000 35%, transparent 100%)`;
  return {
    '--spots': dabs.map((d) => blob(d, 1)).join(', '),
    // Torn bits: ragged-edged patches, each print's own.
    '--tears': tears(
      dabs.filter(() => r() > 0.25).map(([x, y]) => [x, y, at(6, 11), at(5, 9)]),
      Math.floor(r() * 1000),
    ),
    '--bx': `${Math.round(at(0, 320))}px`,
    '--by': `${Math.round(at(0, 320))}px`,
    '--gx': `${Math.round(at(0, 100))}%`,
    '--gy': `${Math.round(at(0, 100))}%`,
    '--gs': `${Math.round(at(70, 130))}%`,
    '--tx': `${Math.round(at(0, 100))}%`,
    '--ty': `${Math.round(at(0, 100))}%`,
    '--ts': `${Math.round(at(45, 90))}%`,
  } as Record<string, string>;
};

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Where the thing sits now, as a transform from the middle of the screen. */
const from = (h: Held) => {
  const r = h.el.getBoundingClientRect();
  const x = r.left + r.width / 2 - window.innerWidth / 2;
  const y = r.top + r.height / 2 - window.innerHeight / 2;
  return `translate(${x}px, ${y}px) rotate(${h.tilt}deg) scale(1)`;
};

/** How big it is held up: as close as fits, not blown up past what it can bear. */
const near = (h: Held, controls: HTMLElement) => {
  const reserve = window.innerHeight - controls.getBoundingClientRect().top + 12;
  const s = Math.min((window.innerWidth * 0.82) / h.w, (window.innerHeight - reserve - 32) / h.h, 2.4);
  return `translateY(-${reserve / 2}px) scale(${Math.max(0.1, s)})`;
};

export default function Lift({ root, enabled }: { root: RefObject<HTMLElement | null>; enabled: boolean }) {
  const [held, setHeld] = useState<Held | null>(null);
  const [leaving, setLeaving] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const pos = useRef<HTMLDivElement>(null);
  const turn = useRef<HTMLDivElement>(null);
  const front = useRef<HTMLDivElement>(null);
  const spin = useRef({ x: 0, y: 0, tx: 0, ty: 0, baseX: 0, baseY: 0, hoverX: 0, hoverY: 0 });
  const animateTurn = useRef<() => void>(() => {});

  const flip = (direction = 1) => {
    const s = spin.current;
    s.baseX = 0;
    s.baseY = (Math.round(s.baseY / 180) + direction) * 180;
    s.hoverX = s.hoverY = 0;
    animateTurn.current();
  };

  // A quick tap and a deliberate hold both work. Let scrolling cancel either.
  useEffect(() => {
    const el = root.current;
    if (!el || !enabled || held) return;
    let timer = 0;
    let target: HTMLElement | null = null;
    let moved = false;
    let sx = 0;
    let sy = 0;
    const cancel = () => {
      window.clearTimeout(timer);
      target?.classList.remove('is-pressing');
      target = null;
    };
    const take = (t: HTMLElement) => {
      const tilt = parseFloat(getComputedStyle(t).rotate) || 0;
      const kind = (t.dataset.lift as Kind) ?? 'print';
      const note =
        kind === 'postit' ? getComputedStyle(t).getPropertyValue('--note').trim() || undefined : undefined;
      t.classList.remove('is-pressing');
      const css = getComputedStyle(t);
      const paper = Object.fromEntries(
        ['--fibre', '--mottle', '--sheet'].map((v) => [v, css.getPropertyValue(v).trim()]),
      );
      const src = t.querySelector('img')?.getAttribute('src') ?? t.textContent ?? '';
      const seed = [...src].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
      setHeld({
        el: t,
        kind,
        w: t.offsetWidth,
        h: t.offsetHeight,
        tilt,
        shape: t.dataset.shape,
        note,
        paper,
        plastic: t.dataset.plastic !== undefined,
        seed,
      });
    };
    const down = (e: PointerEvent) => {
      cancel();
      moved = !e.isPrimary;
      if (moved || e.button > 0) return;
      const t = (e.target as HTMLElement).closest<HTMLElement>('.liftable');
      if (!t || !el.contains(t)) return;
      target = t;
      sx = e.clientX;
      sy = e.clientY;
      t.classList.add('is-pressing');
      timer = window.setTimeout(() => {
        if (target) take(target);
        target = null;
      }, HOLD);
    };
    const move = (e: PointerEvent) => {
      if (target && Math.hypot(e.clientX - sx, e.clientY - sy) > SLOP) {
        moved = true;
        cancel();
      }
    };
    const click = (e: MouseEvent) => {
      const t = (e.target as HTMLElement).closest<HTMLElement>('.liftable');
      if (t && (e.detail === 0 || !moved)) take(t);
    };
    const key = (e: KeyboardEvent) => {
      const t = (e.target as HTMLElement).closest?.<HTMLElement>('.liftable');
      if (t && el.contains(t) && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        take(t);
      }
    };
    // No "save image" menu when a finger rests on a photo.
    const menu = (e: Event) => {
      if ((e.target as HTMLElement).closest('.liftable')) e.preventDefault();
    };
    el.addEventListener('click', click);
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerup', cancel);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('scroll', cancel, { passive: true });
    el.addEventListener('keydown', key);
    el.addEventListener('contextmenu', menu);
    return () => {
      cancel();
      el.removeEventListener('click', click);
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', cancel);
      window.removeEventListener('pointercancel', cancel);
      window.removeEventListener('scroll', cancel);
      el.removeEventListener('keydown', key);
      el.removeEventListener('contextmenu', menu);
    };
  }, [root, enabled, held]);

  // Take it off the page: a copy comes up, the spot it left stays empty.
  useLayoutEffect(() => {
    const modal = dialog.current;
    const actions = controls.current;
    if (!held || !front.current || !pos.current || !modal || !actions) return;
    modal.showModal();
    const copy = held.el.cloneNode(true) as HTMLElement;
    copy.classList.remove('stuck', 'stuck-at', 'stuck-left', 'stuck-right', 'stuck-center', 'liftable');
    for (const attr of ['tabindex', 'role', 'aria-haspopup', 'aria-label']) copy.removeAttribute(attr);
    // Its pen marks point at masks and filters by id; give the copy its own,
    // or they'd resolve to the original's, which is hidden while it's away.
    copy.querySelectorAll<Element>('[id]').forEach((n) => {
      const old = n.id;
      n.id = `${old}-held`;
      copy.querySelectorAll<Element>(`[filter="url(#${old})"], [mask="url(#${old})"]`).forEach((m) => {
        for (const a of ['filter', 'mask']) {
          if (m.getAttribute(a) === `url(#${old})`) m.setAttribute(a, `url(#${old}-held)`);
        }
      });
    });
    copy.style.width = `${held.w}px`;
    copy.style.height = `${held.h}px`;
    front.current.replaceChildren(copy);
    held.el.style.visibility = 'hidden';
    const quick = reduced();
    const p = pos.current;
    const up = p.animate([{ transform: from(held) }, { transform: near(held, actions) }], {
      duration: quick ? 0 : LIFT,
      easing: 'cubic-bezier(.2,.9,.25,1.05)',
      fill: 'forwards',
    });
    // Once it's up, hold it still so it's drawn sharp at its new size.
    up.onfinish = () => {
      p.style.transform = near(held, actions);
      up.cancel();
    };
    if (!quick) {
      turn.current?.animate(
        [{ transform: 'rotateX(0deg) rotateY(0deg)' }, { transform: 'rotateX(16deg) rotateY(-9deg)', offset: 0.45 }, {}],
        { duration: LIFT, easing: 'ease-out' },
      );
    }
    const resize = () => {
      p.style.transform = near(held, actions);
    };
    window.addEventListener('resize', resize);
    const html = document.documentElement;
    const was = html.style.overflow;
    html.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('resize', resize);
      up.cancel();
      html.style.overflow = was;
      held.el.style.visibility = '';
      modal.close();
      held.el.focus({ preventScroll: true });
    };
  }, [held]);

  // In hand: it follows the pointer a touch, and turns when dragged.
  useEffect(() => {
    if (!held) return;
    const s = spin.current;
    Object.assign(s, { x: 0, y: 0, tx: 0, ty: 0, baseX: 0, baseY: 0, hoverX: 0, hoverY: 0 });
    const still = reduced();
    let drag: { x: number; y: number; bx: number; by: number } | null = null;
    // Stop scheduling frames once the object settles, especially on phones.
    let frame = 0;
    const tick = () => {
      frame = 0;
      s.tx = s.baseX + (still ? 0 : s.hoverX);
      s.ty = s.baseY + (still ? 0 : s.hoverY);
      s.x += (s.tx - s.x) * (still ? 1 : 0.14);
      s.y += (s.ty - s.y) * (still ? 1 : 0.14);
      if (turn.current) turn.current.style.transform = `rotateX(${s.x}deg) rotateY(${s.y}deg)`;
      if (Math.abs(s.tx - s.x) + Math.abs(s.ty - s.y) > 0.01) {
        frame = requestAnimationFrame(tick);
      }
    };
    animateTurn.current = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch' && !drag) return;
      animateTurn.current();
      s.hoverY = ((e.clientX / window.innerWidth) * 2 - 1) * 12;
      s.hoverX = -((e.clientY / window.innerHeight) * 2 - 1) * 9;
      if (drag) {
        s.baseY = drag.by + (e.clientX - drag.x) * 0.55;
        s.baseX = Math.max(-65, Math.min(65, drag.bx - (e.clientY - drag.y) * 0.4));
      }
    };
    const down = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest('.inspect-pos')) return;
      drag = { x: e.clientX, y: e.clientY, bx: s.baseX, by: s.baseY };
    };
    const up = () => {
      drag = null;
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        if (!e.repeat) flip(e.key === 'ArrowLeft' ? -1 : 1);
      }
    };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('keydown', key);
    return () => {
      cancelAnimationFrame(frame);
      animateTurn.current = () => {};
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('keydown', key);
    };
  }, [held]);

  // Back where it came from: turned face up, into its spot.
  const putBack = () => {
    if (!held || leaving || !pos.current) return;
    setLeaving(true);
    const s = spin.current;
    // Face up again by the shortest way round.
    s.baseY = Math.round(s.baseY / 360) * 360;
    s.baseX = 0;
    s.hoverX = s.hoverY = 0;
    animateTurn.current();
    const quick = reduced();
    const anim = pos.current.animate([{ transform: getComputedStyle(pos.current).transform }, { transform: from(held) }], {
      duration: quick ? 0 : DROP,
      easing: 'cubic-bezier(.45,0,.2,1)',
      fill: 'forwards',
    });
    anim.onfinish = () => {
      setLeaving(false);
      setHeld(null);
    };
  };

  if (!held) return null;
  const back = held.kind === 'cutout' && held.shape ? { maskImage: `url(${held.shape})` } : undefined;
  return createPortal(
    <dialog
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        putBack();
      }}
      className={`inspect ${hand.variable}${leaving ? ' is-leaving' : ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) putBack();
      }}
      aria-label="Held up close"
      style={held.paper}
    >
      <div
        ref={pos}
        className="inspect-pos"
        style={{ width: held.w, height: held.h, marginLeft: -held.w / 2, marginTop: -held.h / 2 }}
      >
        <div ref={turn} className="inspect-turn">
          <div ref={front} className="inspect-front unfold-panel-copy" />
          {held.plastic && (
            // The plastic's sticky side, with the sheet's fibres pulled off on it.
            <div className="inspect-back-plastic" style={gluing(held.seed + 1)} aria-hidden="true" />
          )}
          <div
            className={`inspect-back is-${held.kind}`}
            style={{
              ...back,
              ...gluing(held.seed),
              ...(held.note ? { ['--note' as string]: held.note } : null),
            }}
            aria-hidden="true"
          >
            {held.kind === 'print' && <PrintBack w={held.w} h={held.h} seed={held.seed} />}
          </div>
        </div>
      </div>
      <div ref={controls} className="inspect-actions meta">
        <button type="button" onClick={() => flip()} aria-keyshortcuts="ArrowLeft ArrowRight">
          turn over
        </button>
        <button type="button" onClick={putBack}>
          put it back
        </button>
      </div>
    </dialog>,
    document.body,
  );
}
