import { useEffect, useMemo, useState } from "react";
import { Pause, Play, RotateCcw } from "./icons";
import type { FamilyDataset } from "./types";

interface GeoStop {
  personId: string;
  personName: string;
  branch: string;
  color: string;
  year: number;
  place: string;
  lat: number;
  lng: number;
  kind: "birth" | "residence" | "death";
}

function project(lat: number, lng: number): { x: number; y: number } {
  const minLng = -118;
  const maxLng = 46;
  const minLat = 18;
  const maxLat = 63;
  const x = ((lng - minLng) / (maxLng - minLng)) * 960 + 20;
  const y = ((maxLat - lat) / (maxLat - minLat)) * 460 + 20;
  return { x, y };
}

function parseYear(s?: string | null): number | null {
  if (!s) return null;
  const m = s.match(/\b(1\d{3}|20\d{2})\b/);
  return m ? Number(m[1]) : null;
}

export function MigrationMap({
  data,
  onSelectPerson,
}: {
  data: FamilyDataset;
  onSelectPerson: (id: string) => void;
}) {
  const stops = useMemo<GeoStop[]>(() => {
    const out: GeoStop[] = [];
    for (const p of Object.values(data.people)) {
      if (p.living) continue;
      const color = data.branches[p.branch]?.color ?? "#e2e8f0";
      if (p.birth?.lat && p.birth?.lng) {
        const y = parseYear(p.birth.date);
        if (y) {
          out.push({
            personId: p.id,
            personName: p.name,
            branch: p.branch,
            color,
            year: y,
            place: p.birth.place || "",
            lat: p.birth.lat,
            lng: p.birth.lng,
            kind: "birth",
          });
        }
      }
      for (const r of p.residences || []) {
        if (r.lat && r.lng) {
          const y = parseYear(r.date);
          if (y) {
            out.push({
              personId: p.id,
              personName: p.name,
              branch: p.branch,
              color,
              year: y,
              place: r.place,
              lat: r.lat,
              lng: r.lng,
              kind: "residence",
            });
          }
        }
      }
      if (p.death?.lat && p.death?.lng) {
        const y = parseYear(p.death.date);
        if (y) {
          out.push({
            personId: p.id,
            personName: p.name,
            branch: p.branch,
            color,
            year: y,
            place: p.death.place || "",
            lat: p.death.lat,
            lng: p.death.lng,
            kind: "death",
          });
        }
      }
    }
    return out.sort((a, b) => a.year - b.year);
  }, [data]);

  const minYear = stops.length ? Math.floor(stops[0].year / 10) * 10 : 1600;
  const maxYear = stops.length ? Math.max(2015, stops[stops.length - 1].year) : 2015;

  const [currentYear, setCurrentYear] = useState(maxYear);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setCurrentYear(maxYear);
  }, [maxYear]);

  useEffect(() => {
    if (!playing) return;
    const step = Math.max(2, Math.round((maxYear - minYear) / 140));
    const id = setInterval(() => {
      setCurrentYear((y) => {
        if (y >= maxYear) {
          setPlaying(false);
          return maxYear;
        }
        return Math.min(maxYear, y + step);
      });
    }, 90);
    return () => clearInterval(id);
  }, [playing, maxYear, minYear]);

  const visibleStops = stops.filter((s) => s.year <= currentYear);

  const arcs = useMemo(() => {
    const out: Array<{ from: { x: number; y: number }; to: { x: number; y: number }; color: string; year: number }> = [];
    for (const l of data.links) {
      if (l.confidence === "disproven") continue;
      const child = data.people[l.child_id];
      const par = data.people[l.parent_id];
      if (!child || !par || child.living) continue;
      const cy = parseYear(child.birth?.date);
      if (par.birth?.lat && par.birth?.lng && child.birth?.lat && child.birth?.lng && cy && cy <= currentYear) {
        if (Math.abs(par.birth.lat - child.birth.lat) > 0.3 || Math.abs(par.birth.lng - child.birth.lng) > 0.3) {
          out.push({
            from: project(par.birth.lat, par.birth.lng),
            to: project(child.birth.lat, child.birth.lng),
            color: data.branches[par.branch]?.color ?? "#94a3b8",
            year: cy,
          });
        }
      }
    }
    return out;
  }, [data, currentYear]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              if (!playing && currentYear >= maxYear) setCurrentYear(minYear);
              setPlaying((p) => !p);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? "Pause" : "Play Migration"}
          </button>
          <button
            onClick={() => {
              setPlaying(false);
              setCurrentYear(maxYear);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Show All
          </button>
        </div>

        <div className="flex min-w-[220px] flex-1 items-center gap-3">
          <span className="text-xs text-slate-400">{minYear}</span>
          <input
            type="range"
            min={minYear}
            max={maxYear}
            value={currentYear}
            onChange={(e) => {
              setPlaying(false);
              setCurrentYear(Number(e.target.value));
            }}
            className="w-full accent-amber-400"
          />
          <span className="w-14 text-right font-mono text-sm font-bold text-amber-300">{currentYear}</span>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#080b12]">
        <svg viewBox="0 0 1000 500" className="h-auto w-full">
          {[25, 35, 45, 55].map((lat) => {
            const p1 = project(lat, -118);
            const p2 = project(lat, 46);
            return <line key={lat} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#162033" strokeWidth="1" />;
          })}
          {[-100, -80, -60, -40, -20, 0, 20, 40].map((lng) => {
            const p1 = project(63, lng);
            const p2 = project(18, lng);
            return <line key={lng} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#162033" strokeWidth="1" />;
          })}

          <text x={project(40, -104).x} y={project(40, -104).y} fill="#475569" fontSize="11" fontWeight="600">
            COLORADO
          </text>
          <text x={project(41, -74).x + 12} y={project(41, -74).y} fill="#475569" fontSize="11" fontWeight="600">
            NEW YORK
          </text>
          <text x={project(26.5, -80.2).x + 12} y={project(26.5, -80.2).y} fill="#475569" fontSize="11" fontWeight="600">
            FLORIDA
          </text>
          <text x={project(49.5, 8).x} y={project(49.5, 8).y} fill="#475569" fontSize="11" fontWeight="600">
            BADEN &amp; WÜRTTEMBERG
          </text>
          <text x={project(37.2, 13).x} y={project(37.2, 13).y} fill="#475569" fontSize="11" fontWeight="600">
            SICILY
          </text>
          <text x={project(47.8, 19.5).x} y={project(47.8, 19.5).y} fill="#475569" fontSize="11" fontWeight="600">
            HUNGARY
          </text>
          <text x={project(55.2, 24.5).x} y={project(55.2, 24.5).y} fill="#475569" fontSize="11" fontWeight="600">
            LITHUANIA / POLAND
          </text>

          {arcs.map((a, i) => {
            const mx = (a.from.x + a.to.x) / 2;
            const my = Math.min(a.from.y, a.to.y) - 45;
            return (
              <path
                key={i}
                d={`M ${a.from.x} ${a.from.y} Q ${mx} ${my} ${a.to.x} ${a.to.y}`}
                fill="none"
                stroke={a.color}
                strokeOpacity="0.55"
                strokeWidth="2"
                strokeDasharray="5 4"
              />
            );
          })}

          {visibleStops.map((s, idx) => {
            const pt = project(s.lat, s.lng);
            const recent = currentYear - s.year <= 10;
            return (
              <g key={`${s.personId}-${s.kind}-${idx}`} className="cursor-pointer" onClick={() => onSelectPerson(s.personId)}>
                {recent && <circle cx={pt.x} cy={pt.y} r="11" fill={s.color} fillOpacity="0.22" />}
                <circle cx={pt.x} cy={pt.y} r={recent ? 5.5 : 4} fill={s.color} stroke="#080b12" strokeWidth="1.5">
                  <title>{`${s.personName} (${s.year} ${s.kind}): ${s.place}`}</title>
                </circle>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {visibleStops.slice(-9).reverse().map((s, i) => (
          <button
            key={i}
            onClick={() => onSelectPerson(s.personId)}
            className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-left hover:border-slate-700"
          >
            <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
            <div className="min-w-0 text-xs">
              <div className="truncate font-semibold text-slate-100">
                {s.personName} <span className="font-mono text-amber-300">({s.year})</span>
              </div>
              <div className="truncate text-slate-400">
                {s.kind}: {s.place}
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
