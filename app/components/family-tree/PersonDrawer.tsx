import { useMemo, useState } from "react";
import {
  buildLineagePath,
  extractYear,
  formatLifeSpan,
  getBranchPalette,
  initialsOf,
  primaryPortraitOf,
  relationshipToRoot,
} from "./helpers";
import { ChevronDown, ChevronRight, ExternalLink, FileText, GitBranch, X } from "./icons";
import type { Confidence, FamilyDataset, MediaItem, ParentLink, Person, RecordImage } from "./types";
import { FamilyComments } from "./FamilyComments";
import { PlacesLived } from "./PlacesLived";
import { RecordThumb, RecordViewer } from "./RecordViewer";

interface PersonDrawerProps {
  data: FamilyDataset;
  person: Person;
  onClose: () => void;
  onSelectPerson: (id: string) => void;
  onShowInTree: (id: string) => void;
  onOpenArtifactFile: (file: string) => void;
}

type DrawerTab = "story" | "family" | "sources" | "notes";

export function PersonDrawer({
  data,
  person,
  onClose,
  onSelectPerson,
  onShowInTree,
  onOpenArtifactFile,
}: PersonDrawerProps) {
  const [tab, setTab] = useState<DrawerTab>("story");
  const [showLineage, setShowLineage] = useState(false);
  const [openRecord, setOpenRecord] = useState<{ image: RecordImage; title: string } | null>(null);

  const portrait = primaryPortraitOf(person);
  const pal = getBranchPalette(person);
  const relLabel = relationshipToRoot(person);
  const spanLabel = formatLifeSpan(person);

  const parentLinks = useMemo(
    () => data.links.filter((l) => l.child_id === person.id && l.confidence !== "disproven"),
    [data.links, person.id]
  );
  const childLinks = useMemo(
    () => data.links.filter((l) => l.parent_id === person.id && l.confidence !== "disproven"),
    [data.links, person.id]
  );

  const spouse = useMemo(() => {
    // Co-parent of this person's child in the direct pedigree
    for (const cl of childLinks) {
      const other = data.links.find(
        (l) => l.child_id === cl.child_id && l.parent_id !== person.id && l.confidence !== "disproven"
      );
      if (other && data.people[other.parent_id]) {
        return data.people[other.parent_id];
      }
    }
    return null;
  }, [childLinks, data.links, data.people, person.id]);

  // Where each spouse was living around the wedding, and the wedding itself, from the records.
  const meeting = useMemo(() => {
    if (person.living || !spouse || spouse.living) return null;
    const findMarriage = (p: Person) => (p.residences || []).find((r) => r.kind === "marriage");
    const marriage = findMarriage(person) || findMarriage(spouse);
    if (!marriage) return null;
    const my = extractYear(marriage.date);
    const before = (p: Person) => {
      const cands = (p.residences || []).filter((r) => r.kind !== "marriage" && r.place);
      let best: (typeof cands)[number] | null = null;
      let bestYear = -1;
      for (const r of cands) {
        const y = extractYear(r.date);
        if (y == null || my == null || y > my) continue;
        if (y > bestYear) {
          best = r;
          bestYear = y;
        }
      }
      if (!best && p.birth?.place) return { place: p.birth.place, date: p.birth.date || "", label: "Born" };
      return best ? { place: best.place || "", date: best.date || "", label: "Living" } : null;
    };
    return { marriage, a: { person, where: before(person) }, b: { person: spouse, where: before(spouse) } };
  }, [person, spouse]);

  // The places a life passed through, in order, without repeats.
  const journey = useMemo(() => {
    if (person.living) return [];
    const pts: Array<{ town: string; year: number | null; label: string }> = [];
    const town = (pl: string) => pl.replace(/\([^)]*\)?/g, "").split(",")[0].trim();
    if (person.birth?.place) pts.push({ town: town(person.birth.place), year: extractYear(person.birth.date), label: "Born" });
    const res = [...(person.residences || [])]
      .filter((r) => r.place && r.kind !== "record")
      .sort((x, y) => (extractYear(x.date) ?? 5000) - (extractYear(y.date) ?? 5000));
    for (const r of res) pts.push({ town: town(r.place || ""), year: extractYear(r.date), label: r.kind === "marriage" ? "Married" : /arrived|ellis/i.test(r.place || "") || r.kind === "immigration" ? "Arrived" : "Lived" });
    if (person.death?.place) pts.push({ town: town(person.death.place), year: extractYear(person.death.date), label: "Died" });
    return pts.filter((pt, i) => i === 0 || pt.town !== pts[i - 1].town || pt.label === "Died" || pt.label === "Married");
  }, [person]);

  const lineagePath = useMemo(() => buildLineagePath(person.id, data), [person.id, data]);

  const relatedStories = useMemo(
    () => data.stories.filter((s) => s.person_ids.includes(person.id)),
    [data.stories, person.id]
  );

  const relatedMysteries = useMemo(
    () => data.mysteries.filter((m) => m.person_id === person.id && m.status === "open"),
    [data.mysteries, person.id]
  );

  const relatedConflicts = useMemo(
    () => (data.conflicts || []).filter((c) => c.person_id === person.id),
    [data.conflicts, person.id]
  );

  const sourceIds = useMemo(() => {
    if (person.living) return [];
    return Array.from(
      new Set([
        ...(person.birth?.sources || []),
        ...(person.death?.sources || []),
        ...(person.burial?.sources || []),
        ...(person.residences || []).flatMap((r) => r.sources || []),
        ...(person.media || []).map((m) => m.source_id).filter((x): x is string => Boolean(x)),
        ...parentLinks.flatMap((l) => l.sources || []),
        ...childLinks.flatMap((l) => l.sources || []),
      ])
    ).filter((sid) => Boolean(data.sources[sid]));
  }, [person, parentLinks, childLinks, data.sources]);

  // Build chronological life events (matching Tyler Beauchamp's Story tab life events!)
  const lifeEvents = useMemo(() => {
    if (person.living) return [];
    const items: Array<{
      year: number;
      dateText: string;
      place: string;
      headline: string;
      detail?: string | null;
      sources: string[];
      media?: MediaItem;
      confidence?: Confidence;
    }> = [];

    if (person.birth?.date || person.birth?.place) {
      items.push({
        year: extractYear(person.birth.date) ?? 0,
        dateText: person.birth.date || "Birth",
        place: person.birth.place || "",
        headline: "Birth",
        detail: person.birth.notes,
        confidence: person.birth.confidence,
        sources: person.birth.sources || [],
      });
    }

    for (const r of person.residences || []) {
      const yr = extractYear(r.date) ?? 9999;
      const matchingMedia = (person.media || []).find(
        (m) => (r.date && m.caption.includes(r.date)) || (r.sources || []).includes(m.source_id || "")
      );
      const isArrival = /arrived|ellis|philadelphia/i.test(r.place || "");
      items.push({
        year: yr,
        dateText: r.date || "Recorded residence",
        place: r.place || "",
        headline:
          r.kind === "immigration" || isArrival
            ? "Arrival"
            : r.kind === "marriage"
              ? "Marriage"
              : r.kind === "naturalization"
                ? "Naturalization"
                : r.kind === "probate"
                  ? "Estate"
                  : r.kind === "record"
                    ? "Record"
                    : `Recorded in ${(r.place || "").split(",")[0]}`,
        detail: r.notes,
        confidence: r.confidence,
        sources: r.sources || [],
        media: matchingMedia,
      });
    }

    if (person.military) {
      items.push({
        year: extractYear(person.military) ?? 1950,
        dateText: extractYear(person.military)?.toString() || "Service",
        place: "",
        headline: "Military service",
        detail: person.military,
        sources: [],
        media: (person.media || []).find((m) => m.type === "military"),
      });
    }

    if (person.death?.date || person.death?.place) {
      items.push({
        year: extractYear(person.death.date) ?? 9999,
        dateText: person.death.date || "Death",
        place: person.death.place || "",
        headline: "Death",
        detail: person.death.notes,
        confidence: person.death.confidence,
        sources: person.death.sources || [],
        media: (person.media || []).find((m) => m.type === "vital_death" || m.type === "newspaper"),
      });
    }

    if (person.burial?.place) {
      items.push({
        year: (extractYear(person.burial.date) ?? extractYear(person.death?.date) ?? 9999) + 0.1,
        dateText: person.burial.date || person.death?.date || "Burial",
        place: person.burial.place,
        headline: "Burial",
        detail: person.burial.notes,
        confidence: person.burial.confidence,
        sources: person.burial.sources || [],
        media: (person.media || []).find((m) => m.type === "headstone"),
      });
    }

    return items.sort((a, b) => a.year - b.year);
  }, [person]);

  const incomingLink: ParentLink | undefined = childLinks[0];
  const artifacts = person.living ? [] : person.media || [];

  return (
    <aside
      aria-label={`${person.name} details`}
      className="fixed inset-x-3 bottom-3 top-16 z-30 flex flex-col overflow-hidden rounded-[28px] border border-black/[0.08] bg-[#FAF9F5]/96 text-[#1D1C1A] shadow-[0_24px_64px_rgba(24,22,18,0.14)] backdrop-blur-xl sm:inset-x-auto sm:bottom-4 sm:right-4 sm:top-4 sm:w-[436px]"
    >
      {/* Card Header */}
      <div className="border-b border-black/[0.06] px-6 pb-4 pt-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            {portrait ? (
              <button
                onClick={() => onOpenArtifactFile(portrait)}
                className="h-14 w-14 shrink-0 overflow-hidden rounded-full border border-black/10 bg-[#EDEAE2] shadow-sm transition hover:scale-105"
              >
                <img src={portrait} alt={person.name} className="h-full w-full object-cover" />
              </button>
            ) : (
              <div
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-black/[0.08]"
                style={{ backgroundColor: pal.fillSoft, color: pal.ink }}
              >
                <span style={{ fontFamily: "'Instrument Serif', Georgia, serif" }} className="text-xl italic">
                  {initialsOf(person.name)}
                </span>
              </div>
            )}

            <div className="min-w-0">
              <h2
                style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
                className="truncate text-[30px] leading-[1.08] tracking-[-0.01em] text-[#1D1C1A]"
              >
                {person.name}
              </h2>
              <p className="mt-0.5 text-xs text-[#6B675E]">
                {relLabel}
                {spanLabel ? `, ${spanLabel}` : person.living ? ", living" : ""}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#6B675E] transition hover:bg-black/[0.06] hover:text-[#1D1C1A]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Action Pill + Proof Pill */}
        <div className="mt-4 flex items-center gap-2">
          <button
            onClick={() => onShowInTree(person.id)}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#1D1C1A] px-4 py-2 text-xs font-medium text-[#FAF9F5] transition hover:bg-[#33312D]"
          >
            <GitBranch className="h-3.5 w-3.5" />
            Show in tree
          </button>
          {incomingLink && !person.living && (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-white/80 px-3.5 py-2 text-xs text-[#4F4B44]">
              <span
                className={`h-2 w-2 rounded-full ${
                  incomingLink.confidence === "proven" ? "bg-[#3B7A57]" : "bg-[#B38338]"
                }`}
              />
              <span className="capitalize">{incomingLink.confidence}</span>
            </div>
          )}
        </div>

        {/* Segmented Sub-tabs: Story | Family | Sources | Notes */}
        <div className="mt-4 grid grid-cols-4 rounded-full bg-[#EFECE4] p-1 text-xs font-medium text-[#6B675E]">
          {(
            [
              ["story", "Story"],
              ["family", "Family"],
              ["sources", `Sources${sourceIds.length ? ` (${sourceIds.length})` : ""}`],
              ["notes", "Notes"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`rounded-full py-1.5 transition ${
                tab === id ? "bg-white text-[#1D1C1A] shadow-sm" : "hover:text-[#1D1C1A]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5 text-sm">
        {/* Lineage Path Pill ("Family path to Brian") */}
        {lineagePath.length > 1 && (
          <div className="rounded-2xl border border-black/[0.06] bg-[#F3F0E8]/80">
            <button
              onClick={() => setShowLineage((v) => !v)}
              className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-medium text-[#3D3A34]"
            >
              <span className="inline-flex items-center gap-2">
                <GitBranch className="h-3.5 w-3.5 text-[#7A756C]" />
                {lineagePath.length - 1}-generation path to {data.people["A-1"]?.name.split(" ")[0] || "Brian"}
              </span>
              {showLineage ? (
                <ChevronDown className="h-3.5 w-3.5 text-[#7A756C]" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 text-[#7A756C]" />
              )}
            </button>
            {showLineage && (
              <div className="border-t border-black/[0.06] px-3.5 py-2.5">
                <ol className="space-y-1 text-xs">
                  {lineagePath.map((stepPerson, idx) => (
                    <li key={stepPerson.id} className="flex items-center justify-between gap-2">
                      <button
                        onClick={() => onSelectPerson(stepPerson.id)}
                        className={`truncate text-left transition hover:underline ${
                          stepPerson.id === person.id ? "font-semibold text-[#1D1C1A]" : "text-[#4A463F]"
                        }`}
                      >
                        {idx + 1}. {stepPerson.name}
                      </button>
                      <span className="shrink-0 text-[11px] text-[#857F75]">{relationshipToRoot(stepPerson)}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        )}

        {person.living ? (
          <div className="rounded-2xl border border-black/[0.06] bg-white/70 p-4 text-xs leading-relaxed text-[#5C584F]">
            Personal dates, locations, and photographs for living relatives are withheld from the public edition. Switch
            to the <b>Family</b> tab to navigate parent and grandparent lines.
          </div>
        ) : null}

        {tab === "story" && !person.living && (
          <>
            {/* Narrative Prose */}
            {(person.biography || person.occupation) && (
              <div className="space-y-2.5 leading-[1.68] text-[#2B2926]">
                {person.occupation && (
                  <p className="text-xs font-medium uppercase tracking-[0.06em] text-[#7A756C]">{person.occupation}</p>
                )}
                {person.biography
                  ? person.biography.split("\n\n").map((para, i) => (
                      <p key={i} className="text-[14.5px]">
                        {para}
                      </p>
                    ))
                  : null}
              </div>
            )}

            {journey.length > 1 && (
              <div className="rounded-2xl border border-black/[0.06] bg-white/60 px-4 py-3">
                <h4 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#7A756C]">Journey</h4>
                <ol className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px] leading-relaxed text-[#2B2926]">
                  {journey.map((pt, i) => (
                    <li key={i} className="flex items-center gap-1.5">
                      {i > 0 && <ChevronRight className="h-3 w-3 text-[#A39E94]" />}
                      <span>
                        <span className="text-[#7A756C]">{pt.label}</span> {pt.town}
                        {pt.year ? <span className="text-[#7A756C]"> {pt.year}</span> : null}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            <PlacesLived person={person} />

            {meeting && (
              <div className="rounded-2xl border border-black/[0.06] bg-white/60 px-4 py-3">
                <h4 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#7A756C]">
                  How {person.name.split(" ")[0]} and {meeting.b.person.name.split(" ")[0]} came together
                </h4>
                <dl className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-[#2B2926]">
                  {[meeting.a, meeting.b].map((side) =>
                    side.where ? (
                      <div key={side.person.id}>
                        <dt className="inline font-medium">{side.person.name.split(" ")[0]}: </dt>
                        <dd className="inline text-[#4F4B44]">
                          {side.where.label.toLowerCase()} in {side.where.place}
                          {side.where.date ? ` (${side.where.date})` : ""}
                        </dd>
                      </div>
                    ) : null
                  )}
                  <div>
                    <dt className="inline font-medium">Married: </dt>
                    <dd className="inline text-[#4F4B44]">
                      {meeting.marriage.date}
                      {meeting.marriage.place ? `, ${meeting.marriage.place}` : ""}
                    </dd>
                  </div>
                </dl>
                {person.notes && /wedding|married|marriage/i.test(person.notes) && (
                  <p className="mt-2 text-[12.5px] leading-relaxed text-[#4F4B44]">{person.notes}</p>
                )}
              </div>
            )}

            {person.leads && person.leads.length > 0 && (
              <div className="rounded-2xl border border-black/[0.06] bg-white/60 px-4 py-3">
                <h4 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#7A756C]">Not yet confirmed</h4>
                <ul className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-[#4F4B44]">
                  {person.leads.map((l, i) => (
                    <li key={i}>{l}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Photos and stories */}
            {artifacts.length > 0 && (
              <div>
                <h3
                  style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
                  className="mb-3 text-[21px] text-[#1D1C1A]"
                >
                  Photos and stories
                </h3>
                <div className="space-y-4">
                  {artifacts.map((m, idx) => (
                    <figure key={idx} className="overflow-hidden rounded-2xl border border-black/[0.08] bg-white shadow-sm">
                      <button
                        onClick={() => onOpenArtifactFile(m.file)}
                        className="block w-full bg-[#F1EFE8]"
                        aria-label={`Open ${m.title || m.caption}`}
                      >
                        <img src={m.file} alt={m.caption} loading="lazy" className="max-h-56 w-full object-contain" />
                      </button>
                      <figcaption className="px-4 py-3">
                        <div className="text-[14px] font-semibold text-[#1D1C1A]">
                          {m.title || m.caption}
                          {m.confidence && m.confidence !== "proven" && (
                            <span className="ml-2 text-[11px] font-normal text-[#8A867C]">
                              {m.confidence === "probable" ? "Probable" : "Lead, unconfirmed"}
                            </span>
                          )}
                        </div>
                        {m.story && <p className="mt-1 text-[13px] leading-relaxed text-[#4F4B44]">{m.story}</p>}
                        {m.credit && <p className="mt-2 text-[11px] leading-snug text-[#8A867C]">{m.credit}</p>}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </div>
            )}

            {/* Chronological Life Events */}
            {lifeEvents.length > 0 && (
              <div>
                <h3
                  style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
                  className="mb-3 text-[21px] text-[#1D1C1A]"
                >
                  Life events
                </h3>
                <div className="relative space-y-5 border-l border-black/10 pl-4">
                  {lifeEvents.map((ev, idx) => (
                    <div key={idx} className="relative">
                      <span className="absolute -left-[20.5px] top-1.5 h-2 w-2 rounded-full border border-[#7A756C] bg-[#FAF9F5]" />
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="text-xs text-[#7A756C]">
                            {[ev.dateText, ev.place].filter(Boolean).join(", ")}
                          </div>
                          <div className="mt-0.5 text-[14px] font-semibold text-[#1D1C1A]">
                            {ev.headline}
                            {ev.confidence && ev.confidence !== "proven" && (
                              <span className="ml-2 text-[11px] font-normal text-[#8A867C]">
                                {ev.confidence === "probable" ? "Probable" : "Lead, unconfirmed"}
                              </span>
                            )}
                          </div>
                          {ev.detail && <p className="mt-1 text-xs leading-relaxed text-[#4F4B44]">{ev.detail}</p>}
                          {ev.sources.length > 0 && (
                            <div className="mt-1.5 space-y-1">
                              {ev.sources.map((sid) => {
                                const src = data.sources[sid];
                                if (!src) return null;
                                return (
                                  <button
                                    key={sid}
                                    onClick={() => setTab("sources")}
                                    className="flex items-center gap-1.5 text-left text-xs text-[#6B675E] hover:text-[#1D1C1A]"
                                  >
                                    <FileText className="h-3 w-3 shrink-0" />
                                    <span className="line-clamp-1">{src.title}</span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                        {ev.media && (
                          <button
                            onClick={() => onOpenArtifactFile(ev.media!.file)}
                            className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-black/10 bg-white p-0.5 shadow-sm transition hover:scale-105"
                          >
                            <img src={ev.media.file} alt={ev.media.caption} className="h-full w-full rounded object-cover" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Related Chapter Stories */}
            {relatedStories.length > 0 && (
              <div className="space-y-2.5 pt-1">
                <h3
                  style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
                  className="text-[21px] text-[#1D1C1A]"
                >
                  Featured chapters
                </h3>
                {relatedStories.map((st) => (
                  <div key={st.id} className="rounded-2xl border border-black/[0.07] bg-white/80 p-4">
                    <div className="text-[11px] font-medium text-[#7A756C]">{st.era}</div>
                    <div
                      style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
                      className="mt-0.5 text-lg leading-snug text-[#1D1C1A]"
                    >
                      {st.title}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#4F4B44]">{st.summary}</p>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {(tab === "family" || (tab === "story" && person.living)) && (
          <div className="space-y-5">
            {/* Parents */}
            <div>
              <div className="mb-2 text-xs font-medium text-[#7A756C]">Parents</div>
              {parentLinks.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-black/10 px-4 py-3 text-xs text-[#7A756C]">
                  Earliest documented frontier on this line.
                </p>
              ) : (
                <div className="space-y-2">
                  {parentLinks.map((l) => {
                    const par = data.people[l.parent_id];
                    if (!par) return null;
                    const pPort = primaryPortraitOf(par);
                    return (
                      <button
                        key={l.id}
                        onClick={() => onSelectPerson(par.id)}
                        className="flex w-full items-center justify-between rounded-2xl border border-black/[0.07] bg-white/80 px-3.5 py-2.5 text-left transition hover:border-black/20 hover:bg-white"
                      >
                        <div className="flex items-center gap-3">
                          {pPort ? (
                            <img src={pPort} alt={par.name} className="h-9 w-9 rounded-full object-cover" />
                          ) : (
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EFECE4] text-xs font-medium text-[#4F4B44]">
                              {initialsOf(par.name)}
                            </div>
                          )}
                          <div>
                            <div className="text-sm font-medium text-[#1D1C1A]">{par.name}</div>
                            <div className="text-xs text-[#7A756C]">
                              {l.role === "father" ? "Father" : "Mother"}
                              {formatLifeSpan(par) ? `, ${formatLifeSpan(par)}` : ""}
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-[#8A847A]" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Spouse */}
            {spouse && (
              <div>
                <div className="mb-2 text-xs font-medium text-[#7A756C]">Partner in tree</div>
                <button
                  onClick={() => onSelectPerson(spouse.id)}
                  className="flex w-full items-center justify-between rounded-2xl border border-black/[0.07] bg-white/80 px-3.5 py-2.5 text-left transition hover:border-black/20 hover:bg-white"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EFECE4] text-xs font-medium text-[#4F4B44]">
                      {initialsOf(spouse.name)}
                    </div>
                    <div>
                      <div className="text-sm font-medium text-[#1D1C1A]">{spouse.name}</div>
                      <div className="text-xs text-[#7A756C]">{formatLifeSpan(spouse) || relationshipToRoot(spouse)}</div>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-[#8A847A]" />
                </button>
              </div>
            )}

            {/* Direct Child in Lineage */}
            {childLinks.length > 0 && (
              <div>
                <div className="mb-2 text-xs font-medium text-[#7A756C]">Child in direct line</div>
                <div className="space-y-2">
                  {childLinks.map((l) => {
                    const ch = data.people[l.child_id];
                    if (!ch) return null;
                    return (
                      <button
                        key={l.id}
                        onClick={() => onSelectPerson(ch.id)}
                        className="flex w-full items-center justify-between rounded-2xl border border-black/[0.07] bg-white/80 px-3.5 py-2.5 text-left transition hover:border-black/20 hover:bg-white"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EFECE4] text-xs font-medium text-[#4F4B44]">
                            {initialsOf(ch.name)}
                          </div>
                          <div>
                            <div className="text-sm font-medium text-[#1D1C1A]">{ch.name}</div>
                            <div className="text-xs text-[#7A756C]">
                              {relationshipToRoot(ch)}
                              {formatLifeSpan(ch) ? `, ${formatLifeSpan(ch)}` : ""}
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-[#8A847A]" />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "sources" && (
          <div className="space-y-2.5">
            {sourceIds.length === 0 ? (
              <p className="text-xs text-[#7A756C]">No public archival citations attached to this profile.</p>
            ) : (
              sourceIds.map((sid) => {
                const s = data.sources[sid];
                return (
                  <div key={sid} className="rounded-2xl border border-black/[0.07] bg-white/85 p-3.5 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-semibold text-[#1D1C1A]">{s.title}</div>
                      {s.url && (
                        <a
                          href={s.url}
                          target="_blank"
                          rel="noreferrer"
                          className="shrink-0 rounded-full p-1 text-[#6B675E] hover:bg-black/[0.06] hover:text-[#1D1C1A]"
                          title="Open archival record"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                    {s.repository && <div className="mt-0.5 text-[11px] font-medium text-[#7A756C]">{s.repository}</div>}
                    <div className="mt-1.5 leading-relaxed text-[#4F4B44]">{s.citation}</div>
                    {s.verbatim && (
                      <blockquote className="mt-2 border-l-2 border-[#D5CFC2] pl-2.5 italic text-[#5C584F]">
                        {s.verbatim}
                      </blockquote>
                    )}
                    {(s.images || []).map((img) => (
                      <RecordThumb
                        key={img.file}
                        image={img}
                        title={s.title}
                        onOpen={() => setOpenRecord({ image: img, title: s.title })}
                      />
                    ))}
                  </div>
                );
              })
            )}
          </div>
        )}

        {openRecord && (
          <RecordViewer image={openRecord.image} title={openRecord.title} onClose={() => setOpenRecord(null)} />
        )}

        {tab === "notes" && (
          <div className="space-y-4 text-xs leading-relaxed text-[#3D3A34]">
            {person.variants && person.variants.length > 0 && !person.living && (
              <div className="rounded-2xl border border-black/[0.07] bg-white/80 p-3.5">
                <div className="font-semibold text-[#1D1C1A]">Recorded name spellings</div>
                <p className="mt-1 text-[#5C584F]">{person.variants.join(", ")}</p>
              </div>
            )}
            {!person.living && person.notes && (
              <div className="rounded-2xl border border-black/[0.07] bg-white/80 p-3.5">
                <div className="font-semibold text-[#1D1C1A]">Research notes</div>
                <p className="mt-1 whitespace-pre-line text-[#4F4B44]">{person.notes}</p>
              </div>
            )}
            {incomingLink?.gap && !person.living && (
              <div className="rounded-2xl border border-[#D8C5A3] bg-[#FBF6EC] p-3.5">
                <div className="font-semibold text-[#6E5123]">Next verification target</div>
                <p className="mt-1 text-[#5E4722]">{incomingLink.gap}</p>
              </div>
            )}
            {relatedMysteries.map((m) => (
              <div key={m.id} className="rounded-2xl border border-[#D8C5A3] bg-[#FBF6EC] p-3.5">
                <div className="font-semibold text-[#6E5123]">{m.title}</div>
                <p className="mt-1 text-[#5E4722]">{m.question}</p>
                {m.next_record && <p className="mt-1.5 text-[#5E4722]">Next record: {m.next_record}</p>}
              </div>
            ))}
            {relatedConflicts.map((c) => (
              <div key={c.id} className="rounded-2xl border border-black/[0.07] bg-white/80 p-3.5">
                <div className="font-semibold text-[#1D1C1A]">
                  Records disagree: {c.fact}
                  {c.status === "resolved" && <span className="ml-1.5 font-normal text-[#7A756C]">(resolved)</span>}
                </div>
                <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-[#4F4B44]">
                  {c.readings.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
                {c.resolution && <p className="mt-1.5 text-[#4F4B44]">{c.resolution}</p>}
                {c.status === "open" && c.settle && <p className="mt-1.5 text-[#5C584F]">Would settle it: {c.settle}</p>}
              </div>
            ))}
            {!person.living && <FamilyComments personId={person.id} personName={person.name} />}
            {person.living && <p className="text-[#7A756C]">No public notes for living relatives.</p>}
          </div>
        )}
      </div>
    </aside>
  );
}
