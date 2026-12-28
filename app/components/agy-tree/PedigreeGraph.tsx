import { useMemo, useState } from "react";
import type { FamilyDataset, ParentLink, Person } from "./types";

interface PedigreeGraphProps {
  data: FamilyDataset;
  selectedId: string | null;
  onSelectPerson: (id: string) => void;
}

const CONF_BADGE: Record<string, string> = {
  proven: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
  probable: "bg-sky-500/20 text-sky-300 border-sky-500/40",
  lead: "bg-amber-500/20 text-amber-300 border-amber-500/40",
  disputed: "bg-rose-500/20 text-rose-300 border-rose-500/40",
};

function yearSpan(p: Person): string {
  const b = p.birth?.date?.match(/\d{4}/)?.[0];
  const d = p.death?.date?.match(/\d{4}/)?.[0];
  if (p.living) return "Living";
  if (b && d) return `${b}–${d}`;
  if (b) return `b. ${b}`;
  if (d) return `d. ${d}`;
  return "";
}

export function PedigreeGraph({ data, selectedId, onSelectPerson }: PedigreeGraphProps) {
  const [branchFilter, setBranchFilter] = useState<string>("all");

  const byGen = useMemo(() => {
    const map = new Map<number, Person[]>();
    for (const p of Object.values(data.people)) {
      if (branchFilter !== "all" && p.branch !== branchFilter && p.branch !== "root") continue;
      const g = p.generation || 1;
      const arr = map.get(g) ?? [];
      arr.push(p);
      map.set(g, arr);
    }
    for (const arr of map.values()) {
      arr.sort((a, b) => (a.ahnentafel ?? 9999) - (b.ahnentafel ?? 9999));
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [data.people, branchFilter]);

  const linkByParent = useMemo(() => {
    const m = new Map<string, ParentLink>();
    for (const l of data.links) {
      if (l.confidence !== "disproven") m.set(l.parent_id, l);
    }
    return m;
  }, [data.links]);

  const genLabels: Record<number, string> = {
    1: "Gen 1: Proband",
    2: "Gen 2: Parents",
    3: "Gen 3: Grandparents",
    4: "Gen 4: Great-Grandparents",
    5: "Gen 5: 2× Great-Grandparents",
    6: "Gen 6: 3× Great-Grandparents",
    7: "Gen 7: 4× Great-Grandparents",
    8: "Gen 8: 5× Great-Grandparents",
    9: "Gen 9: 6× Great-Grandparents",
    10: "Gen 10: 7× Great-Grandparents",
    11: "Gen 11: 8× Great-Grandparents",
    12: "Gen 12: 9× Great-Grandparents",
    13: "Gen 13: 10× Great-Grandparents (1604–1635)",
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <button
          onClick={() => setBranchFilter("all")}
          className={`rounded-lg px-3 py-1.5 font-medium transition ${
            branchFilter === "all" ? "bg-slate-200 text-slate-900" : "bg-slate-800/80 text-slate-300 hover:bg-slate-700"
          }`}
        >
          All 4 Branches
        </button>
        {Object.entries(data.branches).map(([key, b]) => (
          <button
            key={key}
            onClick={() => setBranchFilter(key)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition ${
              branchFilter === key ? "bg-slate-200 text-slate-900" : "bg-slate-800/80 text-slate-300 hover:bg-slate-700"
            }`}
          >
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: b.color }} />
            {b.label.split("(")[0].trim()}
          </button>
        ))}
      </div>

      {byGen.map(([gen, people]) => (
        <section key={gen} className="space-y-2.5">
          <div className="flex items-center gap-3">
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">
              {genLabels[gen] || `Generation ${gen}`}
            </h3>
            <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
              {people.length} recorded
            </span>
            <div className="h-px flex-1 bg-slate-800/80" />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {people.map((p) => {
              const color = data.branches[p.branch]?.color ?? "#f59e0b";
              const link = linkByParent.get(p.id);
              const conf = p.id === "A-1" ? "proven" : link?.confidence ?? "lead";
              const isSel = selectedId === p.id;
              const thumb = p.media?.find((m) => m.type === "portrait" || m.type === "headstone");
              return (
                <button
                  key={p.id}
                  onClick={() => onSelectPerson(p.id)}
                  className={`group flex flex-col justify-between rounded-xl border bg-slate-900/75 p-3.5 text-left transition hover:bg-slate-900 ${
                    isSel ? "border-white ring-1 ring-white/50" : "border-slate-800 hover:border-slate-700"
                  }`}
                  style={{ borderLeftWidth: "4px", borderLeftColor: color }}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-mono text-slate-400">{p.id}</span>
                        <span className={`rounded-full border px-1.5 py-0.5 text-[10px] font-medium uppercase ${CONF_BADGE[conf] ?? CONF_BADGE.lead}`}>
                          {conf}
                        </span>
                      </div>
                      <div className="mt-1 font-semibold text-slate-100 group-hover:text-white">{p.name}</div>
                      <div className="mt-0.5 text-xs text-amber-300/90">{yearSpan(p) || "Dates pending"}</div>
                      <div className="mt-1 line-clamp-2 text-[11px] text-slate-400">
                        {p.birth?.place || p.death?.place || p.residences?.[0]?.place || (p.living ? "Living generation" : "Location pending")}
                      </div>
                    </div>
                    {thumb && (
                      <img
                        src={thumb.file}
                        alt={p.name}
                        className="h-12 w-12 shrink-0 rounded-lg border border-slate-700 object-cover"
                      />
                    )}
                  </div>

                  <div className="mt-2.5 flex items-center justify-between border-t border-slate-800/80 pt-2 text-[11px] text-slate-500">
                    <span className="truncate">{p.occupation || p.branch}</span>
                    {p.media && p.media.length > 0 && (
                      <span className="shrink-0 text-sky-300">{p.media.length} media</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
