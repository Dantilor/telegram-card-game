import { useEffect, useRef } from "react";
// The fold is the perpendicular bisector of the moving paper edge.
// Draw in coordinates local to the page, so the gutters are never stretched.
function sheet(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number,
  t: number,
  dir: number,
  next: HTMLImageElement,
) {
  const a = dir * (0.21 * Math.sin(Math.PI * t) + 0.06);
  const r = w * 2 + h,
    x = w * (dir > 0 ? 1.09 - t * 1.18 : -0.09 + t * 1.18),
    y = h * 0.53;
  function plane() {
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.scale(dir, 1);
  }
  function unplane() {
    ctx.scale(dir, 1);
    ctx.rotate(-a);
    ctx.translate(-x, -y);
  }
  function shade(from: number, to: number, stops: string[]) {
    const g = ctx.createLinearGradient(from, 0, to, 0);
    stops.forEach((v, i) => g.addColorStop(i / (stops.length - 1), v));
    ctx.fillStyle = g;
    ctx.fillRect(from, -r, to - from, 2 * r);
  }
  ctx.drawImage(next, 0, 0, w, h);
  ctx.save();
  plane();
  const curl = w * (0.04 + Math.sin(Math.PI * t) * 0.095);
  shade(0, curl * 1.8, ["#10091d88", "#10091d33", "#10091d0c", "#10091d00"]);
  ctx.beginPath();
  ctx.rect(-r, -r, r + 0.25, 2 * r);
  ctx.clip();
  ctx.save();
  unplane();
  ctx.drawImage(img, 0, 0, w, h);
  ctx.restore();
  shade(-curl * 2, 0, ["#180b2000", "#180b2018", "#180b2066"]);
  ctx.scale(-1, 1);
  unplane();
  ctx.shadowColor = "#08051499";
  ctx.shadowBlur = w * 0.046;
  ctx.shadowOffsetX = -dir * w * 0.023;
  ctx.fillStyle = "#fffbef";
  ctx.fillRect(0, 0, w, h);
  ctx.shadowColor = "transparent";
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.clip();
  ctx.globalAlpha = 0.13;
  ctx.drawImage(img, 0, 0, w, h);
  ctx.globalAlpha = 1;
  plane();
  shade(0, curl * 1.6, [
    "#39233977",
    "#fffefc55",
    "#ffffffb0",
    "#fffaf122",
    "#432e421e",
    "#25162e0c",
    "#ffffff00",
  ]);
  ctx.restore();
}
import type { PointerEvent } from "react";

type Leaf = { to: number; draw: (at: number) => void };
export function usePaper(
  page: number,
  go: (page: number) => void,
  url: (p: number) => string,
  large: boolean,
  total: number,
) {
  const layer = useRef<HTMLCanvasElement>(null),
    front = useRef<HTMLImageElement>(null);
  const busy = useRef(false),
    raf = useRef(0),
    cache = useRef(new Map<number, HTMLImageElement>());
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    progress: number;
    to: number;
    leaf?: Leaf;
  } | undefined>(undefined);
  const suppress = useRef(0),
    source = url(page);
  useEffect(() => {
    const pages = cache.current;
    for (const n of [page - 1, page + 1])
      if (n > 0 && n <= total) {
        const img = new Image();
        img.src = url(n);
        pages.set(n, img);
      }
    return () => {
      pages.clear();
      cancelAnimationFrame(raf.current);
      busy.current = false;
      drag.current = undefined;
      if (layer.current) layer.current.hidden = true;
    };
  }, [page, source, large]);
  function prepare(to: number): Leaf | undefined {
    const c = layer.current,
      img = front.current,
      ctx = c?.getContext("2d"),
      next = cache.current.get(to);
    if (
      !c ||
      !img ||
      !ctx ||
      !next?.naturalWidth ||
      !img.naturalWidth ||
      large ||
      img.closest(".still") ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const w = img.clientWidth,
      h = img.clientHeight,
      d = Math.min(devicePixelRatio, 1.6);
    c.width = w * d;
    c.height = h * d;
    c.style.width = w + "px";
    c.style.height = h + "px";
    ctx.scale(d, d);
    return {
      to,
      draw(t) {
        sheet(ctx, img, w, h, t, to > page ? 1 : -1, next);
        c.hidden = false;
      },
    };
  }
  function animate(leaf: Leaf, initial = 0, finish = true) {
    cancelAnimationFrame(raf.current);
    busy.current = true;
    const start = performance.now(),
      delta = (finish ? 1 : 0) - initial,
      duration = Math.max(150, 680 * Math.abs(delta));
    function frame(time: number) {
      const t = Math.max(0, Math.min(1, (time - start) / duration));
      leaf.draw(
        initial + delta * (initial ? t * (2 - t) : t * t * (3 - 2 * t)),
      );
      if (t < 1) raf.current = requestAnimationFrame(frame);
      else {
        if (finish) go(leaf.to);
        else if (layer.current) layer.current.hidden = true;
        busy.current = false;
      }
    }
    raf.current = requestAnimationFrame(frame);
  }
  function turn(to: number) {
    if (busy.current || drag.current || to < 1 || to > total) return;
    const leaf = prepare(to);
    if (leaf) return animate(leaf);
    go(to);
  }
  function release(e: PointerEvent<HTMLDivElement>, cancel = false) {
    const track = drag.current;
    if (!track || track.id !== e.pointerId) return;
    drag.current = undefined;
    if (!track.to) return;
    suppress.current = performance.now() + 360;
    const dist = (e.clientX - track.x) * Math.sign(page - track.to);
    const finish =
      !cancel &&
      dist > Math.min(55, (front.current?.clientWidth || 400) * 0.16);
    if (track.leaf) animate(track.leaf, track.progress, finish);
    else if (finish) turn(track.to);
  }
  const gesture = {
    onPointerDown(e: PointerEvent<HTMLDivElement>) {
      if (
        large ||
        busy.current ||
        !e.isPrimary ||
        e.button !== 0 ||
        !front.current
      )
        return;
      drag.current = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        progress: 0,
        to: 0,
      };
    },
    onPointerMove(e: PointerEvent<HTMLDivElement>) {
      const track = drag.current;
      if (!track || track.id !== e.pointerId) return;
      const dx = e.clientX - track.x,
        dy = e.clientY - track.y;
      if (!track.to) {
        if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
        const to = page - Math.sign(dx);
        if (to < 1 || to > total) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        track.to = to;
        track.leaf = prepare(to);
      }
      const span = front.current?.clientWidth || 350;
      track.progress = Math.min(
        0.93,
        Math.max(0, ((dx * Math.sign(page - track.to)) / span) * 1.04),
      );
      cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(() =>
        track.leaf?.draw(track.progress),
      );
    },
    onPointerUp: (e: PointerEvent<HTMLDivElement>) => release(e),
    onPointerCancel: (e: PointerEvent<HTMLDivElement>) => release(e, true),
    onPointerLeave(e: PointerEvent<HTMLDivElement>) {
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) release(e, true);
    },
  };
  return {
    layer,
    front,
    turn,
    busy,
    gesture,
    tap: (fn: () => void) => {
      if (!busy.current && performance.now() > suppress.current) fn();
    },
  };
}
