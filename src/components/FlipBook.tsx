// A newspaper you turn by hand. Pages lie flat as ordinary HTML; only while a
// page is turning is it cut into vertical strips, each hinged on the one
// before, so the sheet bends like paper instead of swinging like a door.

import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
  type Ref,
} from 'react';

/** Page widths should divide by this, so strips land on whole pixels. */
export const STRIPS = 8;
const BEND = 74; // degrees of curl across the sheet, mid-turn
const PEEK = 0.07; // how far a page lifts under the pointer

export interface FlipHandle {
  next: () => void;
  prev: () => void;
  goTo: (page: number) => void;
}

interface Props {
  ref?: Ref<FlipHandle>;
  count: number;
  /** The page being read: any page of the open spread. */
  page: number;
  setPage: (page: number) => void;
  renderPage: (page: number) => ReactNode;
  /** Two pages side by side, or one at a time on narrow screens. */
  double: boolean;
  width: number;
  height: number;
}

/** A sheet turning between positions a < b: p = 0 shows a, p = 1 shows b. */
interface Turn {
  a: number;
  b: number;
}

interface Drag {
  x: number;
  y: number;
  dir: 1 | -1;
  live: boolean;
  vx: number;
  lastX: number;
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

export function FlipBook({ ref, count, page, setPage, renderPage, double, width: W, height: H }: Props) {
  // A position is an open spread (double) or a single page.
  const posOf = (pg: number) => (double ? Math.ceil(pg / 2) : pg);
  const pageAt = (pos: number) => (double ? Math.max(0, pos * 2 - 1) : pos);
  const last = posOf(count - 1);
  const pos = Math.min(posOf(page), last);

  // Closed, only half the spread is there: shift it to the middle.
  const shiftOf = (at: number) => (!double ? 0 : at === 0 ? -W / 2 : at === last && count % 2 === 0 ? W / 2 : 0);

  const [turn, setTurn] = useState<Turn | null>(null);
  const turnRef = useRef<Turn | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const p = useRef(0);
  const raf = useRef(0);
  const onMount = useRef<(() => void) | null>(null);
  /** A turn that will finish by itself is under way; peeks and drags don't count. */
  const committed = useRef(false);
  const drag = useRef<Drag | null>(null);
  const swallowClick = useRef(false);

  const slide = (x: number) => {
    if (root.current) root.current.style.transform = x ? `translateX(${x}px)` : '';
  };
  const resting = shiftOf(pos);
  useLayoutEffect(() => {
    if (!turn) slide(resting);
  }, [turn, resting]);
  const shifts = useRef([0, 0]);
  shifts.current = turn ? [shiftOf(turn.a), shiftOf(turn.b)] : [resting, resting];

  const paint = useCallback(
    (v: number) => {
      p.current = v;
      const el = root.current;
      if (!el) return;
      // Holds still for a peek, or the page would slip from under the pointer.
      const k = Math.max(0, Math.min(1, (v - 0.1) / 0.8));
      const [from, to] = shifts.current;
      slide(from + (to - from) * k * k * (3 - 2 * k));
      const bend = BEND * Math.sin(Math.PI * v);
      const base = -180 * v + bend / 2;
      const each = bend / (STRIPS - 1);
      el.querySelectorAll<HTMLElement>('.strip').forEach((s, i) => {
        s.style.transform = `translateX(${i ? W / STRIPS : 0}px) rotateY(${i ? -each : base}deg)`;
        // Shade by the tilt at each hinge, so neighbouring strips blend.
        const shade = (hinge: number) =>
          String(0.34 * Math.max(0, Math.sin((Math.abs(base - each * hinge) * Math.PI) / 180)) ** 1.4);
        s.style.setProperty('--near', shade(i - 0.5));
        s.style.setProperty('--far', shade(i + 0.5));
      });
      el.style.setProperty('--cast-right', String(0.5 * (1 - v) * Math.min(1, v * 8)));
      el.style.setProperty('--cast-left', String(0.5 * v * Math.min(1, (1 - v) * 8)));
    },
    [W],
  );

  const show = (t: Turn | null) => {
    turnRef.current = t;
    setTurn(t);
  };

  // The strips exist only after the render that mounts them.
  useLayoutEffect(() => {
    if (!turn) return;
    paint(p.current);
    onMount.current?.();
    onMount.current = null;
  }, [turn, paint]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const settle = (to: number) => {
    const t = turnRef.current;
    if (!t) return;
    committed.current = false;
    show(null);
    const target = to === 1 ? t.b : t.a;
    if (target !== pos) setPage(pageAt(target));
  };

  const run = (to: number) => {
    cancelAnimationFrame(raf.current);
    const from = p.current;
    const ms = Math.max(160, 820 * Math.abs(to - from) ** 0.6);
    const midway = from > 0.1 && from < 0.9;
    const t0 = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - t0) / ms));
      paint(from + (to - from) * (midway ? 1 - (1 - t) ** 3 : ease(t)));
      if (t < 1) raf.current = requestAnimationFrame(step);
      else if (to === 0 || to === 1) settle(to);
    };
    raf.current = requestAnimationFrame(step);
  };

  /** Lift the sheet between here and `target`, then call `then`. */
  const lift = (target: number, then: () => void) => {
    const t = target > pos ? { a: pos, b: target } : { a: target, b: pos };
    const cur = turnRef.current;
    if (cur && cur.a === t.a && cur.b === t.b) return then(); // already lifted, by a peek
    cancelAnimationFrame(raf.current);
    p.current = target > pos ? 0 : 1;
    onMount.current = then;
    show(t);
  };

  const go = (to: number) => {
    const target = Math.max(0, Math.min(last, to));
    if (target === pos || committed.current) return;
    if (reducedMotion()) return setPage(pageAt(target));
    committed.current = true;
    lift(target, () => run(target > pos ? 1 : 0));
  };

  /** Lift the corner a little while the pointer is on the edge. */
  const peek = (dir: 1 | -1, on: boolean) => {
    const target = pos + dir;
    if (committed.current || drag.current?.live || reducedMotion() || target < 0 || target > last) return;
    if (on) lift(target, () => run(dir === 1 ? PEEK : 1 - PEEK));
    else if (turnRef.current) run(dir === 1 ? 0 : 1);
  };

  useImperativeHandle(ref, () => ({
    next: () => go(pos + 1),
    prev: () => go(pos - 1),
    goTo: (pg) => go(posOf(pg)),
  }));

  const step = useRef(go);
  step.current = go;
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
      if (ev.target instanceof Element && ev.target.closest('input, textarea, select')) return;
      if (ev.key === 'ArrowRight') step.current(pos + 1);
      if (ev.key === 'ArrowLeft') step.current(pos - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pos]);

  // --- Dragging a page across -------------------------------------------------
  const span = W * (double ? 1.7 : 1.1);

  const onDown = (ev: PointerEvent) => {
    swallowClick.current = false;
    if (ev.button || committed.current || reducedMotion()) return;
    drag.current = { x: ev.clientX, y: ev.clientY, dir: 1, live: false, vx: 0, lastX: ev.clientX };
  };
  const onMove = (ev: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = ev.clientX - d.x;
    if (!d.live) {
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(ev.clientY - d.y)) return;
      d.dir = dx < 0 ? 1 : -1;
      const target = pos + d.dir;
      if (target < 0 || target > last) {
        drag.current = null;
        return;
      }
      d.live = true;
      swallowClick.current = true;
      ev.currentTarget.setPointerCapture(ev.pointerId);
      lift(target, () => cancelAnimationFrame(raf.current));
    }
    d.vx = ev.clientX - d.lastX;
    d.lastX = ev.clientX;
    const k = Math.max(0, Math.min(1, (-dx * d.dir) / span));
    paint(d.dir === 1 ? k : 1 - k);
  };
  const onUp = (ev: PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.live) return;
    const k = (-(ev.clientX - d.x) * d.dir) / span;
    const turned = ev.type !== 'pointercancel' && (k > 0.3 || (k > 0.04 && -d.vx * d.dir > 4));
    committed.current = true;
    run((d.dir === 1) === turned ? 1 : 0);
  };

  // --- Rendering --------------------------------------------------------------
  const flat = (i: number, side: 'left' | 'right') => {
    const exists = i >= 0 && i < count;
    return (
      <div className={`leaf-flat ${side}${exists ? '' : ' bare'}`} style={{ width: W, height: H }}>
        {exists && renderPage(i)}
        {turn && exists && <span className={`cast ${side}`} />}
      </div>
    );
  };

  // Under the turning sheet lie the old left page and the new right one.
  const leftPos = turn ? turn.a : pos;
  const rightPos = turn ? turn.b : pos;

  const strip = (i: number, t: Turn): ReactNode => {
    if (i === STRIPS) return null;
    const w = W / STRIPS;
    const face = { width: w + 0.7 };
    return (
      <div className="strip" style={{ width: w, height: H }}>
        <div className="strip-face" style={face}>
          <div style={{ width: W, height: H, marginLeft: -i * w }}>{renderPage(double ? t.a * 2 : t.a)}</div>
          <span className="strip-shade" />
        </div>
        <div className="strip-face verso" style={face}>
          <div style={{ width: W, height: H, marginLeft: -(W - (i + 1) * w) }}>
            {double ? renderPage(t.b * 2 - 1) : <div className="sheet blank" />}
          </div>
          <span className="strip-shade" />
        </div>
        {strip(i + 1, t)}
      </div>
    );
  };

  const edge = (dir: 1 | -1) => (
    <button
      className={'edge ' + (dir === 1 ? 'right' : 'left')}
      aria-label={dir === 1 ? 'Next page' : 'Previous page'}
      onClick={() => go(pos + dir)}
      onPointerEnter={(e) => e.pointerType === 'mouse' && peek(dir, true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && peek(dir, false)}
    />
  );

  return (
    <div
      ref={root}
      className={'book' + (double ? ' double' : '') + (turn ? ' turning' : '')}
      style={{ width: double ? W * 2 : W, height: H }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onDragStart={(ev) => ev.preventDefault()}
      onClickCapture={(ev) => {
        if (!swallowClick.current) return;
        swallowClick.current = false;
        ev.preventDefault();
        ev.stopPropagation();
      }}
    >
      {double && flat(leftPos * 2 - 1, 'left')}
      {double ? flat(rightPos * 2, 'right') : flat(rightPos, 'right')}
      {turn && (
        <div className="leaf-turn" style={{ left: double ? W : 0, width: W, height: H }} aria-hidden inert>
          {strip(0, turn)}
        </div>
      )}
      {pos > 0 && edge(-1)}
      {pos < last && edge(1)}
    </div>
  );
}
