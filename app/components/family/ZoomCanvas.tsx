import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

// Pan by dragging, zoom with the wheel or the buttons. A drag never counts as a click,
// so links inside the canvas only fire on a real click.
export function ZoomCanvas({ children, controls, fitKey, shift }: { children: ReactNode; controls?: ReactNode; fitKey?: string; shift?: boolean }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const [ready, setReady] = useState(false);
  const drag = useRef<{ x: number; y: number; vx: number; vy: number; moved: number } | null>(null);
  const suppressClick = useRef(false);

  const fit = useCallback(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i) return;
    const W = o.clientWidth;
    const H = o.clientHeight;
    const w = i.offsetWidth;
    const h = i.offsetHeight;
    if (!w || !h) return;
    const padTop = 72;
    const padBottom = 88;
    const k = Math.min(W / w, (H - padTop - padBottom) / h) * 0.94;
    setView({ k, x: (W - w * k) / 2, y: padTop + (H - padTop - padBottom - h * k) / 2 });
    setReady(true);
  }, []);

  useLayoutEffect(fit, [fit, fitKey]);
  useEffect(() => {
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [fit]);

  const zoomAt = useCallback((factor: number, cx?: number, cy?: number) => {
    const o = outer.current;
    if (!o) return;
    setView((v) => {
      const k = Math.min(8, Math.max(0.15, v.k * factor));
      const px = cx ?? o.clientWidth / 2;
      const py = cy ?? o.clientHeight / 2;
      const f = k / v.k;
      return { k, x: px - (px - v.x) * f, y: py - (py - v.y) * f };
    });
  }, []);

  useEffect(() => {
    const o = outer.current;
    if (!o) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = o.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), e.clientX - r.left, e.clientY - r.top);
      } else {
        setView((v) => ({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY }));
      }
    };
    o.addEventListener("wheel", onWheel, { passive: false });
    return () => o.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, moved: 0 };
    suppressClick.current = false;
    const move = (ev: PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      const dx = ev.clientX - d.x;
      const dy = ev.clientY - d.y;
      d.moved = Math.max(d.moved, Math.hypot(dx, dy));
      if (d.moved > 4) suppressClick.current = true;
      setView((v) => ({ ...v, x: d.vx + dx, y: d.vy + dy }));
    };
    const up = () => {
      drag.current = null;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  return (
    <div className="absolute inset-0">
      <div
        ref={outer}
        className="absolute inset-0 cursor-grab touch-none overflow-hidden active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onClickCapture={(e) => {
          if (suppressClick.current) {
            e.preventDefault();
            e.stopPropagation();
            suppressClick.current = false;
          }
        }}
      >
        <div
          ref={inner}
          className="absolute left-0 top-0 origin-top-left select-none transition-opacity duration-300"
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`, opacity: ready ? 1 : 0 }}
        >
          {children}
        </div>
      </div>
      <div className={`pointer-events-none absolute bottom-5 right-5 flex items-center gap-2 ${shift ? "sm:right-[460px]" : ""}`}>
        {controls}
        <div className="pointer-events-auto flex items-center rounded-full border border-black/5 bg-white/85 px-1.5 py-1 text-[13px] shadow-sm backdrop-blur">
          <button type="button" aria-label="Zoom out" className="h-7 w-7 rounded-full hover:bg-black/5" onClick={() => zoomAt(1 / 1.25)}>
            –
          </button>
          <span className="w-12 text-center tabular-nums text-[#4A453E]">{Math.round(view.k * 100)}%</span>
          <button type="button" aria-label="Zoom in" className="h-7 w-7 rounded-full hover:bg-black/5" onClick={() => zoomAt(1.25)}>
            +
          </button>
        </div>
        <button
          type="button"
          onClick={fit}
          className="pointer-events-auto rounded-full border border-black/5 bg-white/85 px-3.5 py-1.5 text-[13px] shadow-sm backdrop-blur hover:bg-white"
        >
          Fit
        </button>
      </div>
    </div>
  );
}
