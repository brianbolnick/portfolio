import { useMemo, useState } from "react";
import { Link } from "react-router";
import { geoEqualEarth } from "d3-geo";
import map from "~/data/family-map.json";
import { eventYear, LINES, lineOfPerson, people, yearsLabel, type Person } from "./model";

const projection = geoEqualEarth()
  .rotate(map.rotate as [number, number])
  .scale(map.scale)
  .translate(map.translate as [number, number]);

export const ERAS = [
  { key: "all", label: "All years", from: 0, to: 9999 },
  { key: "1800", label: "Before 1850", from: 0, to: 1849 },
  { key: "1850", label: "1850–1899", from: 1850, to: 1899 },
  { key: "1900", label: "1900–1949", from: 1900, to: 1949 },
  { key: "1950", label: "1950 on", from: 1950, to: 9999 },
] as const;

type Cluster = { x: number; y: number; label: string; people: Map<string, Person>; events: number; labels: Map<string, number> };

const shortPlace = (place: string) => place.split(",")[0].replace(/\(.*?\)/g, "").trim();

function clusters(era: (typeof ERAS)[number]) {
  const out: Cluster[] = [];
  for (const p of people) {
    if (p.living) continue;
    for (const e of p.events ?? []) {
      if (!e.geo || !e.place) continue;
      const y = eventYear(e);
      if (era.key !== "all" && (!y || y < era.from || y > era.to)) continue;
      const xy = projection([e.geo[1], e.geo[0]]);
      if (!xy) continue;
      let c = out.find((c) => Math.hypot(c.x - xy[0], c.y - xy[1]) < 18);
      if (!c) {
        c = { x: xy[0], y: xy[1], label: "", people: new Map(), events: 0, labels: new Map() };
        out.push(c);
      }
      c.people.set(p.id, p);
      c.events++;
      const l = shortPlace(e.place);
      c.labels.set(l, (c.labels.get(l) ?? 0) + 1);
    }
  }
  for (const c of out) c.label = [...c.labels.entries()].sort((a, b) => b[1] - a[1])[0][0];
  return out.sort((a, b) => b.people.size - a.people.size);
}

export function PlacesMap({ era, hrefFor }: { era: (typeof ERAS)[number]; hrefFor: (id: string) => string }) {
  const cs = useMemo(() => clusters(era), [era]);
  const [open, setOpen] = useState<number | null>(null);
  const sel = open !== null ? cs[open] : undefined;
  return (
    <div className="relative" style={{ width: map.width, height: map.height }}>
      <svg width={map.width} height={map.height} role="img" aria-label="Map of where the family lived">
        <rect width={map.width} height={map.height} fill="#E3EAE8" />
        <path d={map.land} fill="#F8F6F0" stroke="#D9D5CA" strokeWidth={0.6} />
        {cs.map((c, i) => {
          const r = 7 + Math.sqrt(c.people.size) * 3.2;
          return (
            <g key={i} className="cursor-pointer" onClick={() => setOpen(open === i ? null : i)}>
              <circle cx={c.x} cy={c.y} r={r + 2.5} fill="#FFFFFF" opacity={0.9} />
              <circle cx={c.x} cy={c.y} r={r} fill={open === i ? "#24211D" : "#46564F"} />
              <text x={c.x} y={c.y} textAnchor="middle" dominantBaseline="central" fontSize={r > 11 ? 9 : 7.5} fill="#fff" fontFamily="Inter, sans-serif" fontWeight={600}>
                {c.people.size}
              </text>
              {(c.people.size > 2 || open === i) && (
                <text x={c.x} y={c.y + r + 9} textAnchor="middle" fontSize={8.5} fill="#3A3631" fontFamily="Inter, sans-serif" stroke="#F8F6F0" strokeWidth={2.5} paintOrder="stroke">
                  {c.label}
                </text>
              )}
              <title>{`${c.label}: ${c.people.size} ${c.people.size === 1 ? "person" : "people"}`}</title>
            </g>
          );
        })}
      </svg>
      {sel && (
        <div className="absolute w-[220px] rounded-xl border border-black/5 bg-white/95 p-3 shadow-lg" style={{ left: Math.min(sel.x + 14, map.width - 230), top: Math.max(8, sel.y - 20) }}>
          <div className="font-['Instrument_Serif'] text-[18px] leading-tight">{sel.label}</div>
          <div className="mb-2 text-[11px] text-[#7A7367]">
            {sel.people.size} {sel.people.size === 1 ? "person" : "people"}
          </div>
          <ul className="max-h-[220px] space-y-1 overflow-y-auto text-[12px]">
            {[...sel.people.values()].map((p) => (
              <li key={p.id}>
                <Link to={hrefFor(p.id)} preventScrollReset className="flex items-center gap-2 hover:underline">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: LINES[lineOfPerson.get(p.id) ?? "self"].color }} />
                  <span className="truncate">{p.name}</span>
                  <span className="ml-auto shrink-0 text-[#9A9387]">{yearsLabel(p)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
