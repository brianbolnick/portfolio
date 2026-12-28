import { useMemo, useState } from "react";
import type { FamilyDataset, ParentLink, Person } from "./types";

interface FanChartProps {
  data: FamilyDataset;
  selectedId: string | null;
  onSelectPerson: (id: string) => void;
  onSelectEmptySlot: (ahnentafel: number, child: Person, role: "father" | "mother") => void;
}

const BRANCH_COLORS: Record<string, { base: string; soft: string; stroke: string }> = {
  root: { base: "#fef3c7", soft: "#fde68a", stroke: "#f59e0b" },
  bolnick: { base: "#3b82f6", soft: "#1d4ed8", stroke: "#93c5fd" },
  stone: { base: "#10b981", soft: "#047857", stroke: "#6ee7b7" },
  pfriender: { base: "#f59e0b", soft: "#b45309", stroke: "#fcd34d" },
  "larosa-pileri": { base: "#ec4899", soft: "#be185d", stroke: "#f9a8d4" },
};

function branchForAhn(n: number): string {
  if (n === 1) return "root";
  let cur = n;
  while (cur > 7) cur = Math.floor(cur / 2);
  if (cur === 2 || cur === 4) return "bolnick";
  if (cur === 5) return "stone";
  if (cur === 3 || cur === 6) return "pfriender";
  if (cur === 7) return "larosa-pileri";
  return "root";
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function arcPath(cx: number, cy: number, rInner: number, rOuter: number, startAngle: number, endAngle: number) {
  const p1 = polarToCartesian(cx, cy, rOuter, startAngle);
  const p2 = polarToCartesian(cx, cy, rOuter, endAngle);
  const p3 = polarToCartesian(cx, cy, rInner, endAngle);
  const p4 = polarToCartesian(cx, cy, rInner, startAngle);
  const large = endAngle - startAngle > 180 ? 1 : 0;
  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${rOuter} ${rOuter} 0 ${large} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${rInner} ${rInner} 0 ${large} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

function yearSpan(p: Person): string {
  const b = p.birth?.date?.match(/\d{4}/)?.[0];
  const d = p.death?.date?.match(/\d{4}/)?.[0];
  if (p.living) return "living";
  if (b && d) return `${b}–${d}`;
  if (b) return `b. ${b}`;
  if (d) return `d. ${d}`;
  return "";
}

export function FanChart({ data, selectedId, onSelectPerson, onSelectEmptySlot }: FanChartProps) {
  const maxAvailableGen = useMemo(() => {
    const gens = Object.values(data.people).map((p) => p.generation || 1);
    return Math.max(4, Math.min(15, Math.max(...gens)));
  }, [data.people]);

  const [maxGen, setMaxGen] = useState<number>(Math.min(9, maxAvailableGen));
  const [hovered, setHovered] = useState<{ label: string; sub: string; conf?: string } | null>(null);

  const byAhn = useMemo(() => {
    const m = new Map<number, Person>();
    for (const p of Object.values(data.people)) {
      if (p.ahnentafel) m.set(p.ahnentafel, p);
    }
    return m;
  }, [data.people]);

  const linkToParent = useMemo(() => {
    const m = new Map<string, ParentLink>();
    for (const l of data.links) {
      if (l.confidence !== "disproven") m.set(l.parent_id, l);
    }
    return m;
  }, [data.links]);

  const cx = 500;
  const cy = 530;
  const totalSpanDeg = 230;
  const startBaseDeg = -totalSpanDeg / 2;

  const ringRadii = useMemo(() => {
    const radii: Array<[number, number]> = [[0, 48]];
    let r = 51;
    const totalAvail = 435;
    const count = Math.max(1, maxGen - 1);
    const weights = Array.from({ length: count }, (_, i) => Math.max(0.55, 1.35 - i * 0.08));
    const sumW = weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < count; i++) {
      const w = (weights[i] / sumW) * totalAvail;
      radii.push([r, r + Math.max(14, w - 2.2)]);
      r += w;
    }
    return radii;
  }, [maxGen]);

  const wedges = useMemo(() => {
    const out: Array<{
      ahn: number;
      gen: number;
      person: Person | null;
      child: Person | null;
      role: "father" | "mother";
      branch: string;
      rIn: number;
      rOut: number;
      a0: number;
      a1: number;
      conf: string;
    }> = [];

    for (let g = 2; g <= maxGen; g++) {
      const count = 1 << (g - 1);
      const step = totalSpanDeg / count;
      const [rIn, rOut] = ringRadii[g - 1];
      const slotSet = new Set<number>();
      for (const ahn of byAhn.keys()) {
        const genOf = Math.floor(Math.log2(ahn)) + 1;
        if (genOf === g) slotSet.add(ahn);
        if (genOf === g - 1) {
          slotSet.add(ahn * 2);
          slotSet.add(ahn * 2 + 1);
        }
      }
      const sortedSlots = Array.from(slotSet).sort((a, b) => a - b);
      for (const ahn of sortedSlots) {
        const i = ahn - count;
        const person = byAhn.get(ahn) ?? null;
        const child = byAhn.get(Math.floor(ahn / 2)) ?? null;
        if (!person && !child) continue;
        const pad = Math.min(0.35, step * 0.08);
        const a0 = startBaseDeg + i * step + pad;
        const a1 = startBaseDeg + (i + 1) * step - pad;
        const branch = person?.branch && person.branch !== "root" ? person.branch : branchForAhn(ahn);
        const link = person ? linkToParent.get(person.id) : undefined;
        out.push({
          ahn,
          gen: g,
          person,
          child,
          role: ahn % 2 === 0 ? "father" : "mother",
          branch,
          rIn,
          rOut,
          a0,
          a1,
          conf: link?.confidence ?? (person ? "lead" : "missing"),
        });
      }
    }
    return out;
  }, [maxGen, ringRadii, byAhn, linkToParent]);

  const rootPerson = byAhn.get(1);

  return (
    <div className="relative flex flex-col items-center">
      <div className="mb-3 flex w-full flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
          {Object.entries(data.branches).map(([key, b]) => (
            <span key={key} className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: b.color }} />
              {b.label.split("(")[0].trim()}
            </span>
          ))}
          <span className="mx-1 text-slate-600">|</span>
          <span className="inline-flex items-center gap-1.5 text-slate-400">
            <span className="h-2.5 w-4 rounded-sm bg-slate-400/70" /> Proven
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-400">
            <span
              className="h-2.5 w-4 rounded-sm border border-slate-400/60"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(45deg, rgba(255,255,255,0.28) 0 2px, transparent 2px 5px)",
              }}
            />{" "}
            Probable
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-400">
            <span className="h-2.5 w-4 rounded-sm border border-dashed border-slate-500" /> Open slot
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          <span className="text-slate-400">Generations:</span>
          {Array.from(new Set([5, 7, 9, 11, maxAvailableGen]))
            .filter((g) => g <= Math.max(9, maxAvailableGen))
            .sort((a, b) => a - b)
            .map((g) => (
              <button
                key={g}
                onClick={() => setMaxGen(g)}
                className={`rounded-md px-2 py-1 font-medium transition ${
                  maxGen === g
                    ? "bg-slate-200 text-slate-900"
                    : "bg-slate-800/80 text-slate-300 hover:bg-slate-700"
                }`}
              >
                {g}
              </button>
            ))}
        </div>
      </div>

      <div className="relative w-full overflow-hidden rounded-2xl border border-slate-800 bg-[#0a0d14] p-2">
        {hovered && (
          <div className="pointer-events-none absolute left-4 top-4 z-10 rounded-lg border border-slate-700/80 bg-slate-900/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
            <div className="font-semibold text-white">{hovered.label}</div>
            <div className="text-slate-400">{hovered.sub}</div>
            {hovered.conf && (
              <div className="mt-0.5 text-[11px] uppercase tracking-wider text-amber-300">
                Confidence: {hovered.conf}
              </div>
            )}
          </div>
        )}

        <svg viewBox="0 0 1000 660" className="mx-auto h-auto max-h-[72vh] w-full select-none">
          <defs>
            <pattern id="agy-uncertain-stripes" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="8" height="8" fill="rgba(12,14,19,0.28)" />
              <line x1="0" y1="0" x2="0" y2="8" stroke="rgba(255,255,255,0.22)" strokeWidth="3" />
            </pattern>
          </defs>

          {wedges.map((w) => {
            const d = arcPath(cx, cy, w.rIn, w.rOut, w.a0, w.a1);
            const midA = (w.a0 + w.a1) / 2;
            const midR = (w.rIn + w.rOut) / 2;
            const pos = polarToCartesian(cx, cy, midR, midA);
            const pal = BRANCH_COLORS[w.branch] ?? BRANCH_COLORS.root;
            const isSel = w.person && selectedId === w.person.id;

            if (!w.person) {
              return (
                <g
                  key={w.ahn}
                  className="cursor-pointer opacity-60 transition hover:opacity-100"
                  onMouseEnter={() =>
                    setHovered({
                      label: `Unknown ${w.role} of ${w.child?.name ?? `A-${Math.floor(w.ahn / 2)}`}`,
                      sub: `Slot A-${w.ahn} (Gen ${w.gen})`,
                    })
                  }
                  onMouseLeave={() => setHovered(null)}
                  onClick={() => w.child && onSelectEmptySlot(w.ahn, w.child, w.role)}
                >
                  <path d={d} fill="rgba(30,41,59,0.22)" stroke="#475569" strokeWidth="1.2" strokeDasharray="4 4" />
                  {w.gen <= 5 && (
                    <text x={pos.x} y={pos.y} textAnchor="middle" dominantBaseline="central" fill="#64748b" fontSize="10">
                      ?
                    </text>
                  )}
                </g>
              );
            }

            const opacity = Math.max(0.45, 0.92 - (w.gen - 2) * 0.08);
            const spanDeg = w.a1 - w.a0;
            const showLabel = spanDeg >= 8;
            const shortName =
              w.gen >= 5
                ? w.person.name.split(" ").slice(-1)[0]
                : w.person.name.length > 20
                ? w.person.name.slice(0, 18) + "…"
                : w.person.name;
            const ys = yearSpan(w.person);
            const textRot = midA > 90 || midA < -90 ? midA + 180 : midA;

            return (
              <g
                key={w.ahn}
                className="cursor-pointer transition-opacity hover:opacity-100"
                onMouseEnter={() =>
                  setHovered({
                    label: `${w.person!.name} (A-${w.ahn})`,
                    sub: w.person!.living
                      ? "Living relative"
                      : [ys, w.person!.birth?.place || w.person!.death?.place].filter(Boolean).join(" — ") || "Dates pending",
                    conf: w.conf,
                  })
                }
                onMouseLeave={() => setHovered(null)}
                onClick={() => onSelectPerson(w.person!.id)}
              >
                <path
                  d={d}
                  fill={pal.base}
                  fillOpacity={opacity}
                  stroke={isSel ? "#ffffff" : "#0c0e13"}
                  strokeWidth={isSel ? 3 : 1.5}
                />
                {w.conf !== "proven" && <path d={d} fill="url(#agy-uncertain-stripes)" pointerEvents="none" />}
                {showLabel && (
                  <g transform={`translate(${pos.x.toFixed(1)}, ${pos.y.toFixed(1)}) rotate(${textRot.toFixed(1)})`}>
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="#0b0f17"
                      fontWeight="700"
                      fontSize={w.gen <= 3 ? "11.5" : w.gen === 4 ? "10" : "8.5"}
                      y={ys && w.gen <= 4 ? -5 : 0}
                    >
                      {shortName}
                    </text>
                    {ys && w.gen <= 4 && (
                      <text textAnchor="middle" dominantBaseline="central" fill="#0f172a" fontWeight="500" fontSize="9" y={8}>
                        {ys}
                      </text>
                    )}
                  </g>
                )}
              </g>
            );
          })}

          {rootPerson && (
            <g
              className="cursor-pointer"
              onClick={() => onSelectPerson(rootPerson.id)}
              onMouseEnter={() => setHovered({ label: rootPerson.name, sub: "Gen 1 (A-1)" })}
              onMouseLeave={() => setHovered(null)}
            >
              <circle
                cx={cx}
                cy={cy}
                r={47}
                fill="#fef3c7"
                stroke={selectedId === rootPerson.id ? "#ffffff" : "#f59e0b"}
                strokeWidth={selectedId === rootPerson.id ? 4 : 2.5}
              />
              <text x={cx} y={cy - 4} textAnchor="middle" fill="#1e293b" fontWeight="800" fontSize="13">
                {rootPerson.name.split(" ")[0]}
              </text>
              <text x={cx} y={cy + 13} textAnchor="middle" fill="#334155" fontWeight="600" fontSize="11">
                {rootPerson.name.split(" ").slice(1).join(" ")}
              </text>
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}
