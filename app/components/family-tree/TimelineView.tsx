import { useMemo } from "react";
import { extractYear, getBranchPalette, initialsOf, primaryPortraitOf, relationshipToRoot } from "./helpers";
import type { FamilyDataset, Person } from "./types";

interface TimelineViewProps {
  data: FamilyDataset;
  subMode: "stories" | "events";
  onSelectPerson: (id: string) => void;
  onOpenArtifactFile: (file: string) => void;
}

interface StoryEntry {
  year: number;
  yearLabel: string;
  title: string;
  body: string;
  image?: string;
  people: Person[];
}

interface RawChronEvent {
  year: number;
  dateLabel: string;
  kind: string;
  place: string;
  person: Person;
  image?: string;
}

export function TimelineView({
  data,
  subMode,
  onSelectPerson,
  onOpenArtifactFile,
}: TimelineViewProps) {
  const storyEntries = useMemo<StoryEntry[]>(() => {
    const entries: StoryEntry[] = data.stories.map((st) => {
      const yr = extractYear(st.era) ?? 1900;
      const people = st.person_ids.map((pid) => data.people[pid]).filter(Boolean);
      return {
        year: yr,
        yearLabel: String(yr),
        title: st.title,
        body: st.body,
        image: st.image,
        people,
      };
    });
    return entries.sort((a, b) => a.year - b.year);
  }, [data.stories, data.people]);

  const allEvents = useMemo<RawChronEvent[]>(() => {
    const list: RawChronEvent[] = [];
    for (const p of Object.values(data.people)) {
      if (p.living) continue;
      const port = primaryPortraitOf(p);
      const bY = extractYear(p.birth?.date);
      if (bY) {
        list.push({
          year: bY,
          dateLabel: p.birth?.date || String(bY),
          kind: "Birth",
          place: p.birth?.place || "",
          person: p,
          image: port || undefined,
        });
      }
      for (const r of p.residences || []) {
        const rY = extractYear(r.date);
        if (rY) {
          const isArrival = /arrived|ellis|philadelphia/i.test(r.place || "");
          list.push({
            year: rY,
            dateLabel: r.date || String(rY),
            kind:
              r.kind === "immigration" || isArrival
                ? "Arrival"
                : r.kind === "marriage"
                  ? "Marriage"
                  : r.kind === "naturalization"
                    ? "Naturalization"
                    : r.kind === "residence"
                      ? "Residence"
                      : "Record",
            place: r.place || "",
            person: p,
          });
        }
      }
      const dY = extractYear(p.death?.date);
      if (dY) {
        list.push({
          year: dY,
          dateLabel: p.death?.date || String(dY),
          kind: "Death",
          place: p.death?.place || "",
          person: p,
        });
      }
    }
    return list.sort((a, b) => a.year - b.year || (a.person.ahnentafel ?? 9999) - (b.person.ahnentafel ?? 9999));
  }, [data.people]);

  return (
    <div className="h-full w-full overflow-y-auto bg-[#FAF9F5] px-5 pb-28 pt-24 sm:px-10">
      <div className="mx-auto max-w-4xl">
        {subMode === "stories" ? (
          <div className="relative space-y-16">
            {/* Vertical Spine */}
            <div className="pointer-events-none absolute bottom-0 left-[92px] top-3 hidden w-px bg-black/[0.08] sm:block" />

            {storyEntries.map((item, idx) => {
              const lead = item.people.find((p) => !p.living) || item.people[0];
              const pal = lead ? getBranchPalette(lead) : getBranchPalette("bolnick");
              const port = lead ? primaryPortraitOf(lead) : null;

              return (
                <article
                  key={idx}
                  className="relative grid grid-cols-1 gap-6 sm:grid-cols-[92px_200px_1fr] sm:items-start sm:gap-8"
                >
                  {/* Left Serif Year */}
                  <div className="relative flex items-center justify-between sm:block sm:pr-5 sm:text-right">
                    <span
                      style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
                      className="text-[40px] leading-none text-[#7A756C]"
                    >
                      {item.yearLabel}
                    </span>
                    <span className="absolute -right-[4.5px] top-3.5 hidden h-2 w-2 rounded-full bg-[#9E988E] sm:block" />
                  </div>

                  {/* Tilted Archival Scan Card */}
                  <div>
                    {item.image && (
                      <button
                        onClick={() => onOpenArtifactFile(item.image!)}
                        className={`block overflow-hidden rounded-lg border border-black/10 bg-white p-2 shadow-[0_10px_28px_rgba(24,22,18,0.09)] transition duration-300 hover:rotate-0 hover:scale-[1.03] ${
                          idx % 2 === 0 ? "-rotate-[1.2deg]" : "rotate-[1.2deg]"
                        }`}
                      >
                        <img src={item.image} alt={item.title} className="h-44 w-full rounded object-cover sm:w-48" />
                      </button>
                    )}
                  </div>

                  {/* Editorial Narrative */}
                  <div className="space-y-3">
                    <h3
                      style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
                      className="text-[31px] leading-[1.12] text-[#1D1C1A]"
                    >
                      {item.title}
                    </h3>
                    <div
                      style={{ fontFamily: "Georgia, serif" }}
                      className="space-y-3 text-[15px] leading-[1.72] text-[#3B3833]"
                    >
                      {item.body.split("\n\n").map((para, pIdx) => (
                        <p key={pIdx}>{para}</p>
                      ))}
                    </div>

                    {lead && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {item.people
                          .filter((p) => !p.living)
                          .slice(0, 4)
                          .map((p) => {
                            const pPort = primaryPortraitOf(p) || (p.id === lead.id ? port : null);
                            return (
                              <button
                                key={p.id}
                                onClick={() => onSelectPerson(p.id)}
                                className="inline-flex items-center gap-2 rounded-full border border-black/[0.07] bg-white/85 py-1 pl-1.5 pr-3 text-xs font-medium text-[#2B2926] shadow-sm transition hover:border-black/20"
                              >
                                {pPort ? (
                                  <img src={pPort} alt={p.name} className="h-5 w-5 rounded-full object-cover" />
                                ) : (
                                  <span
                                    className="flex h-5 w-5 items-center justify-center rounded-full text-[10px]"
                                    style={{ backgroundColor: pal.fillSoft, color: pal.ink }}
                                  >
                                    {initialsOf(p.name)}
                                  </span>
                                )}
                                <span>{p.name}</span>
                              </button>
                            );
                          })}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          /* All Events Stream (1604 -> 2017) */
          <div className="relative space-y-6">
            <div className="pointer-events-none absolute bottom-0 left-[84px] top-2 hidden w-px bg-black/[0.08] sm:block" />
            {allEvents.map((ev, idx) => {
              const showYear = idx === 0 || allEvents[idx - 1].year !== ev.year;
              const pal = getBranchPalette(ev.person);
              return (
                <div key={idx} className="relative grid grid-cols-1 gap-2 sm:grid-cols-[84px_1fr] sm:gap-8">
                  <div className="relative sm:pr-5 sm:text-right">
                    {showYear && (
                      <span
                        style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
                        className="text-[28px] leading-none text-[#7A756C]"
                      >
                        {ev.year}
                      </span>
                    )}
                    <span className="absolute -right-[4px] top-2.5 hidden h-1.5 w-1.5 rounded-full bg-[#B0AAA0] sm:block" />
                  </div>

                  <button
                    onClick={() => onSelectPerson(ev.person.id)}
                    className="flex items-center justify-between gap-4 rounded-2xl border border-black/[0.06] bg-white/80 px-4 py-3 text-left transition hover:border-black/20 hover:bg-white"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-medium"
                        style={{ backgroundColor: pal.fillSoft, color: pal.ink }}
                      >
                        {initialsOf(ev.person.name)}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-[#1D1C1A]">
                          {ev.person.name} <span className="font-normal text-[#7A756C]">({ev.kind.toLowerCase()})</span>
                        </div>
                        <div className="truncate text-xs text-[#6B675E]">
                          {[ev.dateLabel, ev.place].filter(Boolean).join(" — ")}
                        </div>
                      </div>
                    </div>
                    <span className="hidden shrink-0 text-xs text-[#8A847A] md:inline">
                      {relationshipToRoot(ev.person)}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
