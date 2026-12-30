import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { formatLifeSpan, getBranchPalette } from "./helpers";
import type { Confidence, FamilyDataset, Person } from "./types";

// Ancestor tree chart: the focus person on the left, each generation one column
// to the right, father above mother, joined by elbow lines. Every generation in
// the data is drawn (up to the generation limit); the chart scrolls and zooms.
// Rows are packed by known ancestors only, so missing branches take no space.
// Click a card to select; click it again to make it the focus.

interface TreeChartProps {
  data: FamilyDataset;
  selectedId: string | null;
  maxGenLimit: number;
  onSelectPerson: (id: string) => void;
}

const CARD_W = 176;
const CARD_H = 56;
const COL_W = CARD_W + 44;
const ROW_H = CARD_H + 12;
const PAD = 12;

type Slot = { person: Person; key: string; depth: number; x: number; y: number; link?: Confidence; childKey?: string };

const ZOOMS = [0.15, 0.25, 0.35, 0.5, 0.65, 0.8, 1, 1.2];
const DEFAULT_ZOOM = 3;

export function TreeChart({ data, selectedId, maxGenLimit, onSelectPerson }: TreeChartProps) {
  const rootId = useMemo(
    () => Object.values(data.people).find((p) => p.ahnentafel === 1)?.id ?? Object.keys(data.people)[0],
    [data.people],
  );
  const [focusId, setFocusId] = useState(rootId);
  const [zoomIdx, setZoomIdx] = useState(DEFAULT_ZOOM);
  const drag = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.innerWidth < 640) setZoomIdx(2);
  }, []);

  const parents = useMemo(() => {
    const m = new Map<string, { father?: string; mother?: string; fl?: Confidence; ml?: Confidence }>();
    for (const l of data.links) {
      const e = m.get(l.child_id) ?? {};
      if (l.role === "father") Object.assign(e, { father: l.parent_id, fl: l.confidence });
      else Object.assign(e, { mother: l.parent_id, ml: l.confidence });
      m.set(l.child_id, e);
    }
    return m;
  }, [data.links]);

  const focusGen = data.people[focusId]?.generation ?? 1;
  const maxDepth = Math.max(0, maxGenLimit - focusGen);

  const { slots, rows, cols } = useMemo(() => {
    const out: Slot[] = [];
    let nextRow = 0;
    let deepest = 0;
    // Returns the card's centre row: a card with no drawn parents takes the
    // next free row; otherwise it sits midway between its parents' rows.
    const walk = (id: string, key: string, d: number, link?: Confidence, childKey?: string): number => {
      const person = data.people[id];
      const p = d < maxDepth ? parents.get(id) : undefined;
      const above: number[] = [];
      const slotIdx = out.length;
      out.push({ person, key, depth: d, x: 0, y: 0, link, childKey });
      deepest = Math.max(deepest, d);
      if (p?.father && data.people[p.father]) above.push(walk(p.father, `${key}f`, d + 1, p.fl, key));
      if (p?.mother && data.people[p.mother]) above.push(walk(p.mother, `${key}m`, d + 1, p.ml, key));
      const row = above.length ? (above[0] + above[above.length - 1]) / 2 : nextRow++;
      out[slotIdx].x = PAD + d * COL_W;
      out[slotIdx].y = PAD + row * ROW_H;
      return row;
    };
    if (data.people[focusId]) walk(focusId, "r", 0);
    return { slots: out, rows: Math.max(1, nextRow), cols: deepest + 1 };
  }, [focusId, maxDepth, parents, data.people]);

  const width = PAD * 2 + (cols - 1) * COL_W + CARD_W;
  const height = PAD * 2 + (rows - 1) * ROW_H + CARD_H;
  const byKey = useMemo(() => new Map(slots.map((s) => [s.key, s])), [slots]);
  const scale = ZOOMS[zoomIdx];

  // Bring the focus person into view when the focus changes.
  useLayoutEffect(() => {
    const el = scroller.current;
    const root = byKey.get("r");
    if (!el || !root) return;
    el.scrollLeft = 0;
    el.scrollTop = Math.max(0, (root.y + CARD_H / 2) * scale - el.clientHeight / 2);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusId]);

  const focus = data.people[focusId];
  const child = useMemo(() => {
    for (const [c, p] of parents) if (p.father === focusId || p.mother === focusId) return c;
    return null;
  }, [parents, focusId]);

  const zoomTo = (next: number) => {
    const i = Math.min(ZOOMS.length - 1, Math.max(0, next));
    if (i === zoomIdx) return;
    const el = scroller.current;
    if (el) {
      const ratio = ZOOMS[i] / scale;
      const cx = el.scrollLeft + el.clientWidth / 2;
      const cy = el.scrollTop + el.clientHeight / 2;
      requestAnimationFrame(() => {
        el.scrollLeft = cx * ratio - el.clientWidth / 2;
        el.scrollTop = cy * ratio - el.clientHeight / 2;
      });
    }
    setZoomIdx(i);
  };

  const btn = "rounded-full border border-black/[0.08] bg-white px-3 py-1 hover:text-[#1D1C1A]";

  return (
    <div className="flex h-full w-full flex-col bg-[#FAF9F5] px-3 pb-24 pt-20 sm:px-8">
      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-[#6B675E]">
        <span>
          Ancestors of <span className="font-semibold text-[#1D1C1A]">{focus?.name}</span>
        </span>
        {child && (
          <button onClick={() => setFocusId(child)} className={btn}>
            Down one generation
          </button>
        )}
        {focusId !== rootId && (
          <button onClick={() => setFocusId(rootId)} className={btn}>
            Back to {data.people[rootId]?.name.split(" ")[0]}
          </button>
        )}
        <span className="ml-auto flex items-center gap-1">
          <button onClick={() => zoomTo(zoomIdx - 1)} className={btn} aria-label="Zoom out">
            −
          </button>
          <span className="w-12 text-center tabular-nums">{Math.round(scale * 100)}%</span>
          <button onClick={() => zoomTo(zoomIdx + 1)} className={btn} aria-label="Zoom in">
            +
          </button>
        </span>
      </div>
      <div
        ref={scroller}
        className="min-h-0 flex-1 cursor-grab overflow-auto rounded-xl active:cursor-grabbing"
        onPointerDown={(e) => {
          const el = scroller.current;
          if (!el || e.pointerType !== "mouse") return;
          drag.current = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop, moved: false };
        }}
        onPointerMove={(e) => {
          const el = scroller.current;
          const d = drag.current;
          if (!el || !d) return;
          const dx = e.clientX - d.x;
          const dy = e.clientY - d.y;
          if (!d.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
          d.moved = true;
          el.scrollLeft = d.left - dx;
          el.scrollTop = d.top - dy;
        }}
        onPointerUp={() => {
          setTimeout(() => (drag.current = null), 0);
        }}
        onPointerLeave={() => (drag.current = null)}
        onClickCapture={(e) => {
          if (drag.current?.moved) e.stopPropagation();
        }}
      >
        <svg
          width={width * scale}
          height={height * scale}
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`Ancestor chart for ${focus?.name ?? ""}`}
        >
          {slots.map((s) => {
            const kid = s.childKey ? byKey.get(s.childKey) : undefined;
            if (!kid) return null;
            const fromX = kid.x + CARD_W;
            const midX = fromX + (COL_W - CARD_W) / 2;
            const weak = s.link && s.link !== "proven";
            return (
              <path
                key={`l${s.key}`}
                d={`M${fromX},${kid.y + CARD_H / 2} H${midX} V${s.y + CARD_H / 2} H${s.x}`}
                fill="none"
                stroke="#B8B3A8"
                strokeWidth={1.4}
                strokeDasharray={weak ? "4 4" : undefined}
              />
            );
          })}
          {slots.map((s) => {
            const pal = getBranchPalette(s.person);
            const sel = selectedId === s.person.id;
            const span = formatLifeSpan(s.person);
            const name = s.person.name.length > 25 ? `${s.person.name.slice(0, 24)}…` : s.person.name;
            const hasParents = !!parents.get(s.person.id);
            const cx = s.x + CARD_W / 2;
            return (
              <g
                key={s.key}
                className="cursor-pointer"
                onClick={() => (sel && s.depth > 0 && hasParents ? setFocusId(s.person.id) : onSelectPerson(s.person.id))}
              >
                <rect
                  x={s.x}
                  y={s.y}
                  width={CARD_W}
                  height={CARD_H}
                  rx={10}
                  fill={pal.fill}
                  stroke={sel ? "#1D1C1A" : "rgba(0,0,0,0.06)"}
                  strokeWidth={sel ? 2 : 1}
                  strokeDasharray={s.link === "lead" ? "5 4" : undefined}
                />
                <text
                  x={cx}
                  y={s.y + 24}
                  textAnchor="middle"
                  fill={pal.ink}
                  fontSize={15}
                  style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
                >
                  {name}
                </text>
                {span && (
                  <text
                    x={cx}
                    y={s.y + 42}
                    textAnchor="middle"
                    fill={pal.ink}
                    fillOpacity={0.66}
                    fontSize={11}
                    style={{ fontFamily: "'Inter', system-ui, sans-serif" }}
                  >
                    {span}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
