import { useMemo } from "react";
import { formatLifeSpan, getBranchPalette, initialsOf, primaryPortraitOf, relationshipToRoot } from "./helpers";
import type { FamilyDataset, Person } from "./types";

interface PedigreeGraphProps {
  data: FamilyDataset;
  selectedId: string | null;
  branchFilter: string | null;
  maxGenLimit: number;
  onSelectPerson: (id: string) => void;
}

export function PedigreeGraph({
  data,
  selectedId,
  branchFilter,
  maxGenLimit,
  onSelectPerson,
}: PedigreeGraphProps) {
  const byGen = useMemo(() => {
    const map = new Map<number, Person[]>();
    for (const p of Object.values(data.people)) {
      if (p.generation > maxGenLimit) continue;
      if (branchFilter && p.branch !== branchFilter && p.generation >= 3) continue;
      const list = map.get(p.generation) || [];
      list.push(p);
      map.set(p.generation, list);
    }
    for (const arr of map.values()) {
      arr.sort((a, b) => (a.ahnentafel ?? 99999) - (b.ahnentafel ?? 99999));
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [data.people, branchFilter, maxGenLimit]);

  return (
    <div className="h-full w-full overflow-y-auto bg-[#FAF9F5] px-5 pb-28 pt-20 sm:px-10">
      <div className="mx-auto max-w-6xl space-y-10">
        {byGen.map(([gen, people]) => {
          const sampleRel = people[0] ? relationshipToRoot(people[0]).replace(/^(Paternal |Maternal )/, "") : "";
          return (
            <section key={gen}>
              <div className="mb-3.5 flex items-baseline justify-between border-b border-black/[0.08] pb-2">
                <div className="flex items-baseline gap-3">
                  <h3
                    style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
                    className="text-2xl text-[#1D1C1A]"
                  >
                    Generation {gen}
                  </h3>
                  {gen > 1 && <span className="text-xs capitalize text-[#7A756C]">{sampleRel}s</span>}
                </div>
                <span className="text-xs text-[#7A756C]">
                  {people.length} {people.length === 1 ? "person" : "people"}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {people.map((p) => {
                  const pal = getBranchPalette(p);
                  const port = primaryPortraitOf(p);
                  const span = formatLifeSpan(p);
                  const isSel = selectedId === p.id;
                  return (
                    <button
                      key={p.id}
                      onClick={() => onSelectPerson(p.id)}
                      className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition ${
                        isSel
                          ? "border-[#1D1C1A] bg-white shadow-md"
                          : "border-black/[0.07] bg-white/80 hover:border-black/20 hover:bg-white"
                      }`}
                    >
                      {port ? (
                        <img
                          src={port}
                          alt={p.name}
                          className="h-11 w-11 shrink-0 rounded-full border border-black/10 object-cover"
                        />
                      ) : (
                        <div
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-black/[0.08]"
                          style={{ backgroundColor: pal.fillSoft, color: pal.ink }}
                        >
                          <span style={{ fontFamily: "'Instrument Serif', Georgia, serif" }} className="text-base italic">
                            {initialsOf(p.name)}
                          </span>
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div
                          style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
                          className="truncate text-[19px] leading-tight text-[#1D1C1A]"
                        >
                          {p.name}
                        </div>
                        <div className="mt-0.5 truncate text-xs text-[#6B675E]">
                          {p.living ? "Living relative" : span || p.birth?.place?.split(",")[0] || "Dates unrecorded"}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
