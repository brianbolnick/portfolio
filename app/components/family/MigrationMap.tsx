import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { geoEqualEarth } from "d3-geo";
import map from "~/data/family-map.json";
import { eventYear, LINES, lifeYears, lineOfPerson, people, type LineKey } from "./model";

const START = 1830;
const END = 2025;

const projection = geoEqualEarth()
  .rotate(map.rotate as [number, number])
  .scale(map.scale)
  .translate(map.translate as [number, number]);

type Stop = { year: number; xy: [number, number]; place: string };
type Track = { id: string; name: string; line: LineKey; from: number; to: number; stops: Stop[]; jitter: [number, number] };

function hash(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0;
  return h;
}

const LABELS: [string, number, number][] = [
  ["New York", -73.95, 40.68],
  ["Florida", -80.2, 26.1],
  ["Denver", -104.99, 39.74],
  ["Sicily", 13.0, 37.8],
  ["Baden & Württemberg", 8.4, 48.1],
  ["Hungary", 19.5, 47.2],
  ["Vilnius", 25.28, 54.69],
];

function buildTracks(): Track[] {
  const out: Track[] = [];
  for (const p of people) {
    if (p.living) continue;
    const stops: Stop[] = [];
    for (const e of p.events ?? []) {
      const y = eventYear(e);
      if (!y || !e.geo) continue;
      const xy = projection([e.geo[1], e.geo[0]]);
      if (xy) stops.push({ year: y, xy: xy as [number, number], place: e.place ?? "" });
    }
    if (!stops.length) continue;
    stops.sort((a, b) => a.year - b.year);
    const { birth, death } = lifeYears(p);
    const h = hash(p.id);
    const ang = ((h & 1023) / 1023) * Math.PI * 2;
    const r = 3 + ((h >> 10) & 7);
    out.push({
      id: p.id,
      name: p.name,
      line: lineOfPerson.get(p.id) ?? "self",
      from: birth ?? stops[0].year,
      to: death ?? stops[stops.length - 1].year + 3,
      stops,
      jitter: [Math.cos(ang) * r, Math.sin(ang) * r],
    });
  }
  return out;
}

export function MigrationMap({ hrefFor, selected }: { hrefFor: (id: string) => string; selected?: string }) {
  const tracks = useMemo(buildTracks, []);
  const [year, setYear] = useState(1890);
  const [playing, setPlaying] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

  useEffect(() => {
    if (!playing) return;
    timer.current = setInterval(() => {
      setYear((y) => {
        if (y >= END) {
          setPlaying(false);
          return END;
        }
        return y + 1;
      });
    }, 140);
    return () => clearInterval(timer.current);
  }, [playing]);

  const visible = tracks
    .filter((t) => t.from <= year && year <= t.to)
    .map((t) => {
      const past = t.stops.filter((s) => s.year <= year);
      const at = past.length ? past[past.length - 1] : t.stops[0];
      return { t, at, past: past.length ? past : [t.stops[0]] };
    });
  const count = visible.length;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={() => {
            if (year >= END) setYear(START);
            setPlaying((p) => !p);
          }}
          className="rounded-full bg-[#2B2722] px-4 py-1.5 text-sm font-medium text-[#F5F0E6] hover:bg-black"
        >
          {playing ? "Pause" : "Play"}
        </button>
        <input
          type="range"
          min={START}
          max={END}
          value={year}
          onChange={(e) => {
            setPlaying(false);
            setYear(Number(e.target.value));
          }}
          className="w-64 accent-[#A13D2D]"
          aria-label="Year"
        />
        <span className="font-hero text-4xl leading-none text-[#2B2722]">{year}</span>
        <span className="text-sm text-[#6B6358]">{count} {count === 1 ? "person" : "people"} on the map</span>
      </div>

      <div className="mt-3 overflow-hidden rounded-lg border border-[#D9D0C0] bg-[#E9EEF0]">
        <svg viewBox={`0 0 ${map.width} ${map.height}`} className="h-auto w-full" role="img" aria-label="Migration map">
          <path d={map.land} fill="#F5F0E6" stroke="#CFC6B6" strokeWidth={0.6} />
          {LABELS.map(([label, lon, lat]) => {
            const xy = projection([lon, lat]);
            if (!xy) return null;
            return (
              <text key={label} x={xy[0]} y={xy[1] + 22} textAnchor="middle" fontSize={11} fill="#8A8072" letterSpacing={0.5}>
                {label.toUpperCase()}
              </text>
            );
          })}
          {visible.map(({ t, past }) =>
            past.length > 1 ? (
              <polyline
                key={`trail-${t.id}`}
                points={past.map((s) => `${s.xy[0] + t.jitter[0]},${s.xy[1] + t.jitter[1]}`).join(" ")}
                fill="none"
                stroke={LINES[t.line].color}
                strokeOpacity={0.35}
                strokeWidth={1.25}
              />
            ) : null,
          )}
          {visible.map(({ t, at }) => (
            <Link key={t.id} to={hrefFor(t.id)} preventScrollReset>
              <circle
                r={t.id === selected ? 7 : 4.5}
                fill={LINES[t.line].color}
                stroke="#FBF8F2"
                strokeWidth={1.5}
                style={{
                  transform: `translate(${at.xy[0] + t.jitter[0]}px, ${at.xy[1] + t.jitter[1]}px)`,
                  transition: "transform 600ms ease-in-out",
                }}
              >
                <title>{`${t.name}, ${at.year}: ${at.place}`}</title>
              </circle>
            </Link>
          ))}
        </svg>
      </div>
      <p className="mt-2 text-sm text-[#6B6358]">
        Each dot is a person at their last recorded place as of that year: a birth, census, marriage, arrival or death. Places are
        approximate, and people whose records only say "Russia" or "Italy" aren't shown.
      </p>
    </div>
  );
}
