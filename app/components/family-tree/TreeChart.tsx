import { useEffect, useMemo, useRef, useState } from "react";
import { formatLifeSpan, getBranchPalette } from "./helpers";
import type { Confidence, FamilyDataset, Person } from "./types";

// Ancestor tree chart: the focus person at the bottom, parents above, connected
// with elbow lines. Click a card to select; click again to make it the focus.
// Responsive by depth: phones show 3 generations, wider screens 4 or 5, and the
// SVG scales to its container. Layout idea from ourfamily.md's tree view (MIT).

interface TreeChartProps {
  data: FamilyDataset;
  selectedId: string | null;
  onSelectPerson: (id: string) => void;
}

const CARD_W = 168;
const CARD_H = 62;
const GAP_X = 14;
const ROW_H = 118;

type Slot = { person: Person | null; ahn: number; depth: number; x: number; y: number; link?: Confidence };

function useDepth() {
  const [depth, setDepth] = useState(4);
  useEffect(() => {
    const pick = () => setDepth(window.innerWidth < 640 ? 3 : window.innerWidth < 1280 ? 4 : 5);
    pick();
    window.addEventListener("resize", pick);
    return () => window.removeEventListener("resize", pick);
  }, []);
  return depth;
}

export function TreeChart({ data, selectedId, onSelectPerson }: TreeChartProps) {
  const rootId = useMemo(
    () => Object.values(data.people).find((p) => p.ahnentafel === 1)?.id ?? Object.keys(data.people)[0],
    [data.people],
  );
  const [focusId, setFocusId] = useState(rootId);
  const depth = useDepth();
  const history = useRef<string[]>([]);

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

  const slots = useMemo(() => {
    const out: Slot[] = [];
    const width = 2 ** (depth - 1) * (CARD_W + GAP_X);
    const walk = (id: string | undefined, ahn: number, d: number, link?: Confidence) => {
      if (d >= depth) return;
      const perRow = 2 ** d;
      const idx = ahn - perRow;
      const colW = width / perRow;
      const x = colW * idx + colW / 2;
      const y = (depth - 1 - d) * ROW_H;
      const person = id ? data.people[id] ?? null : null;
      out.push({ person, ahn, depth: d, x, y, link });
      const p = id ? parents.get(id) : undefined;
      walk(p?.father, ahn * 2, d + 1, p?.fl);
      walk(p?.mother, ahn * 2 + 1, d + 1, p?.ml);
    };
    walk(focusId, 1, 0);
    return out;
  }, [focusId, depth, parents, data.people]);

  const width = 2 ** (depth - 1) * (CARD_W + GAP_X);
  const height = (depth - 1) * ROW_H + CARD_H;
  const byAhn = new Map(slots.map((s) => [s.ahn, s]));

  const focus = data.people[focusId];
  const child = useMemo(() => {
    for (const [c, p] of parents) if (p.father === focusId || p.mother === focusId) return c;
    return null;
  }, [parents, focusId]);

  const refocus = (id: string) => {
    history.current.push(focusId);
    setFocusId(id);
  };

  return (
    <div className="flex h-full w-full flex-col bg-[#FAF9F5] px-3 pb-24 pt-20 sm:px-8">
      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-[#6B675E]">
        <span>
          Ancestors of <span className="font-semibold text-[#1D1C1A]">{focus?.name}</span>
        </span>
        {child && (
          <button
            onClick={() => refocus(child)}
            className="rounded-full border border-black/[0.08] bg-white px-3 py-1 hover:text-[#1D1C1A]"
          >
            Down one generation
          </button>
        )}
        {focusId !== rootId && (
          <button
            onClick={() => setFocusId(rootId)}
            className="rounded-full border border-black/[0.08] bg-white px-3 py-1 hover:text-[#1D1C1A]"
          >
            Back to {data.people[rootId]?.name.split(" ")[0]}
          </button>
        )}
      </div>
      <div className="min-h-0 flex-1">
        <svg
          viewBox={`-8 -8 ${width + 16} ${height + 16}`}
          preserveAspectRatio="xMidYMid meet"
          className="h-full w-full"
          role="img"
          aria-label={`Ancestor chart for ${focus?.name ?? ""}`}
        >
          {slots.map((s) => {
            if (s.depth === 0 || !s.person) return null;
            const kid = byAhn.get(Math.floor(s.ahn / 2));
            if (!kid) return null;
            const midY = s.y + CARD_H + (ROW_H - CARD_H) / 2;
            const weak = s.link && s.link !== "proven";
            return (
              <path
                key={`l${s.ahn}`}
                d={`M${s.x},${s.y + CARD_H} V${midY} H${kid.x} V${kid.y}`}
                fill="none"
                stroke="#B8B3A8"
                strokeWidth={1.4}
                strokeDasharray={weak ? "4 4" : undefined}
              />
            );
          })}
          {slots.map((s) => {
            const left = s.x - CARD_W / 2;
            if (!s.person) {
              return s.depth === 0 ? null : (
                <rect
                  key={s.ahn}
                  x={left}
                  y={s.y}
                  width={CARD_W}
                  height={CARD_H}
                  rx={10}
                  fill="none"
                  stroke="#D9D5CC"
                  strokeDasharray="3 4"
                />
              );
            }
            const pal = getBranchPalette(s.person);
            const sel = selectedId === s.person.id;
            const span = formatLifeSpan(s.person);
            const name = s.person.name.length > 24 ? `${s.person.name.slice(0, 23)}…` : s.person.name;
            const hasParents = !!parents.get(s.person.id);
            return (
              <g
                key={s.ahn}
                className="cursor-pointer"
                onClick={() => (sel && s.depth > 0 && hasParents ? refocus(s.person!.id) : onSelectPerson(s.person!.id))}
              >
                <rect
                  x={left}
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
                  x={s.x}
                  y={s.y + 26}
                  textAnchor="middle"
                  fill={pal.ink}
                  fontSize={15}
                  style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
                >
                  {name}
                </text>
                {span && (
                  <text
                    x={s.x}
                    y={s.y + 45}
                    textAnchor="middle"
                    fill={pal.ink}
                    fillOpacity={0.66}
                    fontSize={11}
                    style={{ fontFamily: "'Inter', system-ui, sans-serif" }}
                  >
                    {span}
                  </text>
                )}
                {s.depth === depth - 1 && hasParents && (
                  <text x={s.x + CARD_W / 2 - 12} y={s.y + 14} textAnchor="middle" fill={pal.ink} fillOpacity={0.5} fontSize={11}>
                    ▲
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
