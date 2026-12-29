import { useMemo, useState } from "react";
import { extractYear } from "./helpers";
import type { Person } from "./types";

interface Place {
  key: string;
  label: string;
  date?: string;
  year: number | null;
  place: string;
}

function cleanPlace(raw: string): string {
  return raw
    .replace(/\([^)]*\)/g, "")
    .replace(/\s+,/g, ",")
    .replace(/\s{2,}/g, " ")
    .trim()
    .replace(/,$/, "");
}

export function PlacesLived({ person }: { person: Person }) {
  const places = useMemo(() => {
    if (person.living) return [] as Place[];
    const out: Place[] = [];
    const push = (label: string, date: string | null | undefined, place: string | null | undefined) => {
      if (!place) return;
      const c = cleanPlace(place);
      if (!c || out.some((p) => p.place === c && p.label === label)) return;
      out.push({ key: `${label}-${out.length}`, label, date: date ?? undefined, year: extractYear(date), place: c });
    };
    push("Born", person.birth?.date, person.birth?.place);
    for (const r of person.residences || []) {
      if (r.kind === "record") continue;
      const label =
        r.kind === "marriage" ? "Married" : r.kind === "immigration" ? "Arrived" : r.kind === "naturalization" ? "Naturalized" : "Lived";
      push(label, r.date, r.place);
    }
    push("Died", person.death?.date, person.death?.place);
    push("Buried", person.burial?.date, person.burial?.place);
    return out.sort((a, b) => (a.year ?? 5000) - (b.year ?? 5000));
  }, [person]);

  const [selected, setSelected] = useState(0);
  if (places.length === 0) return null;
  const cur = places[Math.min(selected, places.length - 1)];
  const q = encodeURIComponent(cur.place);

  return (
    <div className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white/60">
      <h4 className="px-4 pt-3 text-[11px] font-medium uppercase tracking-[0.06em] text-[#7A756C]">Places</h4>
      <div className="mt-2 aspect-[16/10] w-full bg-[#E8E4DA]">
        <iframe
          key={cur.place}
          title={`Map of ${cur.place}`}
          src={`https://maps.google.com/maps?q=${q}&z=${/\d/.test(cur.place) ? 16 : 11}&output=embed`}
          className="h-full w-full border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
      <div className="flex items-center justify-between gap-2 px-4 pt-2 text-[12px]">
        <span className="truncate text-[#2B2926]">{cur.place}</span>
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${q}`}
          target="_blank"
          rel="noreferrer"
          className="shrink-0 text-[#5A564F] underline decoration-black/20 underline-offset-2 hover:text-[#1D1C1A]"
        >
          Open in Google Maps
        </a>
      </div>
      <ol className="mt-2 divide-y divide-black/[0.05] border-t border-black/[0.05]">
        {places.map((p, i) => (
          <li key={p.key}>
            <button
              onClick={() => setSelected(i)}
              className={`flex w-full items-baseline gap-3 px-4 py-2 text-left text-[13px] ${
                p === cur ? "bg-[#EFECE4]" : "hover:bg-black/[0.03]"
              }`}
            >
              <span className="w-[86px] shrink-0 text-[#7A756C]">
                {p.label}
                {p.year ? ` ${p.year}` : ""}
              </span>
              <span className="text-[#2B2926]">{p.place}</span>
            </button>
          </li>
        ))}
      </ol>
      <p className="px-4 py-2 text-[11px] text-[#8A857B]">Some old street numbers have since changed.</p>
    </div>
  );
}
