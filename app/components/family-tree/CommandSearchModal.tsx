import { useEffect, useMemo, useRef, useState } from "react";
import { collectResolvedArtifacts, formatLifeSpan, getBranchPalette, initialsOf, relationshipToRoot } from "./helpers";
import { FileText, MapPin, Search, X } from "./icons";
import type { FamilyDataset } from "./types";

interface CommandSearchModalProps {
  data: FamilyDataset;
  onClose: () => void;
  onSelectPerson: (id: string) => void;
  onSelectPlace: (placeKey: string) => void;
  onOpenArtifactFile: (file: string) => void;
}

export function CommandSearchModal({
  data,
  onClose,
  onSelectPerson,
  onSelectPlace,
  onOpenArtifactFile,
}: CommandSearchModalProps) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const artifacts = useMemo(() => collectResolvedArtifacts(data), [data]);

  const placesList = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of Object.values(data.people)) {
      if (p.living) continue;
      for (const pl of [p.birth?.place, p.death?.place, ...(p.residences || []).map((r) => r.place)]) {
        if (!pl) continue;
        const town = pl.split(",")[0].trim();
        if (town.length < 3 || /arrived/i.test(town)) continue;
        counts.set(town, (counts.get(town) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([town, count]) => ({ town, count }));
  }, [data.people]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const people = Object.values(data.people)
      .filter((p) => {
        if (!q) return p.generation <= 4 || p.ahnentafel === 6204;
        return [p.name, ...(p.variants || []), p.birth?.place, p.death?.place, p.occupation, p.id]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => (a.ahnentafel ?? 99999) - (b.ahnentafel ?? 99999))
      .slice(0, 8);

    const places = placesList
      .filter((pl) => (!q ? true : pl.town.toLowerCase().includes(q)))
      .slice(0, q ? 5 : 4);

    const arts = artifacts
      .filter((a) => (!q ? false : `${a.title} ${a.narrative} ${a.person.name}`.toLowerCase().includes(q)))
      .slice(0, 4);

    return { people, places, arts };
  }, [query, data.people, placesList, artifacts]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/25 px-4 pt-20 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-3xl border border-black/10 bg-[#FAF9F5] shadow-[0_24px_70px_rgba(24,22,18,0.2)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-black/[0.07] px-5 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-[#7A756C]" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ancestors, towns, trades, or records..."
            className="flex-1 bg-transparent text-sm text-[#1D1C1A] placeholder:text-[#8A847A] focus:outline-none"
          />
          <button
            onClick={onClose}
            className="rounded-full p-1 text-[#7A756C] hover:bg-black/[0.06] hover:text-[#1D1C1A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[65vh] space-y-5 overflow-y-auto p-4">
          {results.people.length > 0 && (
            <div>
              <div className="mb-1.5 px-2 text-[11px] font-medium uppercase tracking-wider text-[#8A847A]">
                People
              </div>
              <div className="space-y-1">
                {results.people.map((p) => {
                  const pal = getBranchPalette(p);
                  return (
                    <button
                      key={p.id}
                      onClick={() => {
                        onSelectPerson(p.id);
                        onClose();
                      }}
                      className="flex w-full items-center justify-between rounded-2xl px-3 py-2 text-left transition hover:bg-black/[0.05]"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium"
                          style={{ backgroundColor: pal.fillSoft, color: pal.ink }}
                        >
                          {initialsOf(p.name)}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-[#1D1C1A]">{p.name}</div>
                          <div className="text-xs text-[#6B675E]">
                            {relationshipToRoot(p)}
                            {formatLifeSpan(p) ? `, ${formatLifeSpan(p)}` : ""}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono text-[11px] text-[#8A847A]">Gen {p.generation}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {results.places.length > 0 && (
            <div>
              <div className="mb-1.5 px-2 text-[11px] font-medium uppercase tracking-wider text-[#8A847A]">
                Places
              </div>
              <div className="space-y-1">
                {results.places.map((pl) => (
                  <button
                    key={pl.town}
                    onClick={() => {
                      onSelectPlace(pl.town);
                      onClose();
                    }}
                    className="flex w-full items-center justify-between rounded-2xl px-3 py-2 text-left transition hover:bg-black/[0.05]"
                  >
                    <div className="flex items-center gap-2.5 text-sm text-[#1D1C1A]">
                      <MapPin className="h-4 w-4 text-[#7A756C]" />
                      <span>{pl.town}</span>
                    </div>
                    <span className="text-xs text-[#7A756C]">{pl.count} events</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.arts.length > 0 && (
            <div>
              <div className="mb-1.5 px-2 text-[11px] font-medium uppercase tracking-wider text-[#8A847A]">
                Artifacts
              </div>
              <div className="space-y-1">
                {results.arts.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => {
                      onOpenArtifactFile(a.file);
                      onClose();
                    }}
                    className="flex w-full items-center justify-between rounded-2xl px-3 py-2 text-left transition hover:bg-black/[0.05]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <FileText className="h-4 w-4 shrink-0 text-[#7A756C]" />
                      <span className="truncate text-sm text-[#1D1C1A]">{a.title}</span>
                    </div>
                    <span className="shrink-0 text-xs text-[#7A756C]">{a.year || a.type}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.people.length === 0 && results.places.length === 0 && results.arts.length === 0 && (
            <p className="py-6 text-center text-xs text-[#7A756C]">
              No matching ancestors, towns, or documents for &ldquo;{query}&rdquo;.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
