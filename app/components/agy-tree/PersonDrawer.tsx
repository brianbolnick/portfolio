import { useState } from "react";
import { Award, BookOpen, Calendar, ExternalLink, FileText, MapPin, ShieldCheck, X } from "./icons";
import type { FamilyDataset, MediaItem, ParentLink, Person } from "./types";

interface PersonDrawerProps {
  data: FamilyDataset;
  person: Person;
  onClose: () => void;
  onSelectPerson: (id: string) => void;
}

const CONF_STYLE: Record<string, { label: string; cls: string; bar: string }> = {
  proven: { label: "Proven", cls: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40", bar: "w-full bg-emerald-400" },
  probable: { label: "Probable", cls: "bg-sky-500/20 text-sky-300 border-sky-500/40", bar: "w-3/4 bg-sky-400" },
  lead: { label: "Lead", cls: "bg-amber-500/20 text-amber-300 border-amber-500/40", bar: "w-1/3 bg-amber-400" },
  disputed: { label: "Disputed", cls: "bg-rose-500/20 text-rose-300 border-rose-500/40", bar: "w-1/4 bg-rose-400" },
  disproven: { label: "Disproven", cls: "bg-slate-700 text-slate-400 border-slate-600", bar: "w-0 bg-slate-500" },
};

export function PersonDrawer({ data, person, onClose, onSelectPerson }: PersonDrawerProps) {
  const [lightbox, setLightbox] = useState<MediaItem | null>(null);

  const parentLinks = data.links.filter((l) => l.child_id === person.id && l.confidence !== "disproven");
  const childLinks = data.links.filter((l) => l.parent_id === person.id && l.confidence !== "disproven");
  const incomingLink: ParentLink | undefined = childLinks[0];
  const conf = CONF_STYLE[incomingLink?.confidence ?? (person.id === "A-1" ? "proven" : "lead")];

  const relatedStories = data.stories.filter((s) => s.person_ids.includes(person.id));

  const sourceIds = Array.from(
    new Set([
      ...(person.birth?.sources || []),
      ...(person.death?.sources || []),
      ...(person.burial?.sources || []),
      ...(person.residences || []).flatMap((r) => r.sources || []),
      ...parentLinks.flatMap((l) => l.sources || []),
      ...childLinks.flatMap((l) => l.sources || []),
    ])
  ).filter((sid) => Boolean(data.sources[sid]));

  const branchColor = data.branches[person.branch]?.color ?? "#f59e0b";

  return (
    <>
      <aside className="fixed inset-y-0 right-0 z-40 flex w-full max-w-xl flex-col border-l border-slate-800 bg-[#111520] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 p-5">
          <div>
            <div className="flex items-center gap-2 text-xs">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: branchColor }} />
              <span className="font-mono text-slate-400">
                {person.id}, Gen {person.generation}
              </span>
              <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${conf.cls}`}>
                {conf.label}
              </span>
              {incomingLink?.blind_verified && (
                <span className="inline-flex items-center gap-1 rounded-full border border-violet-500/40 bg-violet-500/20 px-2 py-0.5 text-[11px] text-violet-300">
                  <ShieldCheck className="h-3 w-3" /> Blind verified
                </span>
              )}
            </div>
            <h2 className="mt-1.5 text-xl font-bold text-white">{person.name}</h2>
            {person.variants && person.variants.length > 0 && (
              <p className="text-xs text-slate-400">Also recorded as: {person.variants.join(", ")}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="rounded-lg border border-slate-700 p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close dossier"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5 text-sm">
          {incomingLink && (
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Parent-to-child proof strength</span>
                <span className="font-medium text-slate-200">
                  {incomingLink.sources.length} source{incomingLink.sources.length === 1 ? "" : "s"}
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div className={`h-full rounded-full ${conf.bar}`} />
              </div>
              {incomingLink.gap && <p className="mt-2 text-xs text-amber-300/90">Note: {incomingLink.gap}</p>}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <Calendar className="h-3.5 w-3.5" /> Birth
              </div>
              <div className="mt-1 font-medium text-slate-100">
                {person.living ? "Private (living)" : person.birth?.date || "Unknown"}
              </div>
              <div className="text-xs text-slate-400">{person.living ? "—" : person.birth?.place || "—"}</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <Calendar className="h-3.5 w-3.5" /> Death / Status
              </div>
              <div className="mt-1 font-medium text-slate-100">
                {person.living ? "Living" : person.death?.date || "Unknown"}
              </div>
              <div className="text-xs text-slate-400">{person.living ? "Private" : person.death?.place || "—"}</div>
            </div>
          </div>

          {(person.occupation || person.military || person.burial?.place) && (
            <div className="space-y-1.5 rounded-xl border border-slate-800 bg-slate-900/50 p-3.5 text-xs">
              {person.occupation && (
                <div>
                  <span className="text-slate-400">Occupation: </span>
                  <span className="text-slate-100">{person.occupation}</span>
                </div>
              )}
              {person.military && (
                <div className="flex items-center gap-1.5">
                  <Award className="h-3.5 w-3.5 text-amber-400" />
                  <span className="text-slate-400">Military: </span>
                  <span className="text-slate-100">{person.military}</span>
                </div>
              )}
              {person.burial?.place && (
                <div>
                  <span className="text-slate-400">Burial: </span>
                  <span className="text-slate-100">{person.burial.place}</span>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-3.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Parents</div>
              <div className="mt-2 space-y-1.5">
                {parentLinks.length === 0 ? (
                  <p className="text-xs text-slate-500">Frontier leaf</p>
                ) : (
                  parentLinks.map((l) => {
                    const par = data.people[l.parent_id];
                    if (!par) return null;
                    return (
                      <button
                        key={l.id}
                        onClick={() => onSelectPerson(par.id)}
                        className="flex w-full items-center justify-between rounded-lg bg-slate-800/70 px-2.5 py-1.5 text-left text-xs hover:bg-slate-800"
                      >
                        <span className="font-medium text-sky-300">
                          {l.role === "father" ? "Father:" : "Mother:"} {par.name}
                        </span>
                        <span className="text-[10px] uppercase text-slate-400">{l.confidence}</span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-3.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Direct Descendant</div>
              <div className="mt-2 space-y-1.5">
                {childLinks.length === 0 ? (
                  <p className="text-xs text-slate-500">Root</p>
                ) : (
                  childLinks.map((l) => {
                    const ch = data.people[l.child_id];
                    if (!ch) return null;
                    return (
                      <button
                        key={l.id}
                        onClick={() => onSelectPerson(ch.id)}
                        className="flex w-full items-center justify-between rounded-lg bg-slate-800/70 px-2.5 py-1.5 text-left text-xs hover:bg-slate-800"
                      >
                        <span className="font-medium text-sky-300">{ch.name}</span>
                        <span className="font-mono text-[10px] text-slate-400">{ch.id}</span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {!person.living && (person.biography || person.notes) && (
            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <BookOpen className="h-3.5 w-3.5" /> Life Summary &amp; Notes
              </div>
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-200">
                {person.biography || person.notes}
              </p>
            </div>
          )}

          {!person.living && person.residences && person.residences.length > 0 && (
            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <MapPin className="h-3.5 w-3.5" /> Residences &amp; Timeline
              </div>
              <ul className="space-y-1.5 text-xs">
                {person.residences.map((r, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="w-16 shrink-0 font-mono text-amber-300">{r.date || "—"}</span>
                    <span className="text-slate-200">{r.place}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {person.media && person.media.length > 0 && (
            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
              <div className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Photos &amp; Primary Document Scans ({person.media.length})
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {person.media.map((m, i) => (
                  <button
                    key={i}
                    onClick={() => setLightbox(m)}
                    className="group overflow-hidden rounded-lg border border-slate-700 bg-slate-950 text-left hover:border-amber-400"
                  >
                    <img src={m.file} alt={m.caption} className="h-32 w-full object-cover transition group-hover:scale-105" />
                    <div className="line-clamp-2 p-2 text-[11px] text-slate-300">{m.caption}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {relatedStories.length > 0 && (
            <div className="space-y-2.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Stories</div>
              {relatedStories.map((st) => (
                <div key={st.id} className="rounded-xl border border-amber-500/20 bg-amber-950/10 p-4">
                  <div className="font-semibold text-amber-200">{st.title}</div>
                  <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-slate-200">{st.body}</p>
                </div>
              ))}
            </div>
          )}

          {sourceIds.length > 0 && (
            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <FileText className="h-3.5 w-3.5" /> Cited Sources ({sourceIds.length})
              </div>
              <div className="space-y-2.5">
                {sourceIds.map((sid) => {
                  const s = data.sources[sid];
                  return (
                    <div key={sid} className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-semibold text-slate-100">
                          [{s.id}] {s.title}
                        </span>
                        {s.url && (
                          <a
                            href={s.url}
                            target="_blank"
                            rel="noreferrer"
                            className="shrink-0 text-sky-400 hover:text-sky-300"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">{s.citation}</div>
                      {s.verbatim && (
                        <blockquote className="mt-2 border-l-2 border-slate-700 pl-2.5 text-[11px] italic text-slate-300">
                          {s.verbatim}
                        </blockquote>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </aside>

      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-6"
          onClick={() => setLightbox(null)}
        >
          <img
            src={lightbox.file}
            alt={lightbox.caption}
            className="max-h-[75vh] max-w-[92vw] rounded-lg border border-slate-700 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
          <div className="mt-3 max-w-2xl rounded-xl border border-slate-800 bg-slate-900/95 p-4 text-center text-xs text-slate-200">
            <div className="font-semibold text-white">{lightbox.caption}</div>
            {lightbox.transcription && <p className="mt-1.5 text-slate-300">Transcription: {lightbox.transcription}</p>}
            {lightbox.translation && <p className="mt-1 text-amber-200">Translation: {lightbox.translation}</p>}
          </div>
        </div>
      )}
    </>
  );
}
