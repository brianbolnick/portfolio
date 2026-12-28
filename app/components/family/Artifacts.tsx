import { useEffect } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Link, useNavigate } from "react-router";
import { shortTitle } from "./PersonDrawer";
import { cleanReview, isPublicRecordUrl, LINES, lineOfPerson, peopleInSource, recordKind, sources, type Source } from "./model";

// Records that name at least one ancestor, oldest first.
export const RECORDS = sources
  .filter((s) => s.id !== "S001" && (peopleInSource.get(s.id)?.length ?? 0) > 0)
  .sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999) || (a.title ?? "").localeCompare(b.title ?? ""));

const excerpt = (t?: string) =>
  (t ?? "")
    .replace(/[|*`#>_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 420);

// Paper tones and sizes vary so the gallery reads like a table of documents.
const PAPERS = ["#F7F2E6", "#F2EAD8", "#FBF8F1", "#EFE6D2", "#F5F0E4"];
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

export function ArtifactsGallery({ href }: { href: (over: Record<string, string | null>) => string }) {
  return (
    <div className="absolute inset-0 overflow-y-auto px-5 pb-28 pt-24 sm:px-10">
      <div className="mx-auto max-w-[1400px] columns-2 gap-6 sm:columns-3 lg:columns-4 xl:columns-5">
        {RECORDS.map((s) => {
          const h = hash(s.id);
          const tall = s.transcription ? 220 + (h % 120) : 130 + (h % 60);
          return (
            <Link
              key={s.id}
              to={href({ doc: s.id })}
              preventScrollReset
              className="group mb-6 block break-inside-avoid"
            >
              <div
                className="relative overflow-hidden rounded-[3px] border border-black/[0.07] p-4 shadow-[0_1px_2px_rgba(40,30,20,0.06),0_8px_24px_-12px_rgba(40,30,20,0.18)] transition-transform duration-200 group-hover:-translate-y-1"
                style={{ background: PAPERS[h % PAPERS.length], minHeight: tall }}
              >
                <div className="text-[9.5px] uppercase tracking-[0.16em] text-[#8A8173]">
                  {recordKind(s)}
                  {s.year ? ` · ${s.year}` : ""}
                </div>
                <div className="mt-2 font-['Instrument_Serif'] text-[19px] leading-[1.08] text-[#2A2520]">{shortTitle(s.title)}</div>
                {s.transcription && (
                  <p className="mt-3 font-['Instrument_Serif'] text-[11.5px] italic leading-[1.45] text-[#6E6557]">{excerpt(s.transcription)}</p>
                )}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12" style={{ background: `linear-gradient(transparent, ${PAPERS[h % PAPERS.length]})` }} />
              </div>
              <div className="mt-2 truncate px-0.5 text-[12px] text-[#7A7367]">
                {(peopleInSource.get(s.id) ?? []).map((p) => p.name).join(", ")}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function ArtifactsIndex({ href }: { href: (over: Record<string, string | null>) => string }) {
  return (
    <div className="absolute inset-0 overflow-y-auto px-5 pb-28 pt-24 sm:px-10">
      <table className="mx-auto w-full max-w-5xl text-left text-[14px]">
        <thead>
          <tr className="border-b border-black/10 text-[11px] uppercase tracking-[0.14em] text-[#8A8173]">
            <th className="py-2 pr-4 font-medium">Year</th>
            <th className="py-2 pr-4 font-medium">Record</th>
            <th className="hidden py-2 pr-4 font-medium sm:table-cell">Kind</th>
            <th className="hidden py-2 font-medium md:table-cell">People</th>
          </tr>
        </thead>
        <tbody>
          {RECORDS.map((s) => (
            <tr key={s.id} className="border-b border-black/[0.06] align-top hover:bg-black/[0.02]">
              <td className="py-3 pr-4 tabular-nums text-[#7A7367]">{s.year ?? "—"}</td>
              <td className="py-3 pr-4">
                <Link to={href({ doc: s.id })} preventScrollReset className="text-[#24211D] hover:underline">
                  {s.title}
                </Link>
              </td>
              <td className="hidden py-3 pr-4 text-[#7A7367] sm:table-cell">{recordKind(s)}</td>
              <td className="hidden py-3 text-[#4A453E] md:table-cell">{(peopleInSource.get(s.id) ?? []).map((p) => p.name).join(", ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ArtifactViewer({
  s,
  href,
  hrefFor,
}: {
  s: Source;
  href: (over: Record<string, string | null>) => string;
  hrefFor: (id: string) => string;
}) {
  const navigate = useNavigate();
  const i = RECORDS.findIndex((r) => r.id === s.id);
  const prev = RECORDS[(i - 1 + RECORDS.length) % RECORDS.length];
  const next = RECORDS[(i + 1) % RECORDS.length];
  const ppl = peopleInSource.get(s.id) ?? [];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") navigate(href({ doc: null }), { preventScrollReset: true });
      if (e.key === "ArrowLeft") navigate(href({ doc: prev.id }), { preventScrollReset: true });
      if (e.key === "ArrowRight") navigate(href({ doc: next.id }), { preventScrollReset: true });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [href, navigate, prev.id, next.id]);

  const circle = "flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white/80 hover:bg-white/20";
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#1B1A18] text-white">
      <div className="flex items-center justify-between px-6 py-4">
        <span className="font-mono text-[12px] tracking-wider text-white/60">
          {String(i + 1).padStart(4, "0")} / {String(RECORDS.length).padStart(4, "0")}
        </span>
        <div className="flex gap-2">
          {isPublicRecordUrl(s.url) && (
            <a href={s.url} target="_blank" rel="noreferrer" className={circle} aria-label="Open the original record">
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
                <path d="M4 10L10 4M5 4h5v5" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" />
              </svg>
            </a>
          )}
          <Link to={href({ doc: null })} preventScrollReset className={circle} aria-label="Close">
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
              <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </Link>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-4 px-4 pb-4 lg:flex-row lg:px-6 lg:pb-6">
        <div className="relative flex min-h-0 flex-1 items-center justify-center">
          <Link to={href({ doc: prev.id })} preventScrollReset className={`${circle} absolute left-0 z-10 hidden sm:flex`} aria-label="Previous record">
            ‹
          </Link>
          <div className="flex h-full w-full max-w-[620px] flex-col overflow-hidden">
            <div className="min-h-0 flex-1 overflow-y-auto rounded-[3px] bg-[#F4EEDF] px-7 py-8 text-[#2A2520] shadow-2xl">
              <div className="text-[10px] uppercase tracking-[0.18em] text-[#8A8173]">{recordKind(s)}</div>
              <h2 className="mt-2 font-['Instrument_Serif'] text-[28px] leading-[1.05]">{shortTitle(s.title)}</h2>
              {s.transcription ? (
                <div className="artifact-md mt-5 text-[13px] leading-[1.55]">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{s.transcription}</ReactMarkdown>
                </div>
              ) : (
                <p className="mt-6 text-[14px] leading-relaxed text-[#6E6557]">
                  No transcription here yet. Census pages, recent records and subscription images are kept off this page; the
                  summary beside this card says what the record shows.
                </p>
              )}
            </div>
            <div className="mt-3 text-center">
              <div className="font-['Instrument_Serif'] text-[22px] italic">{shortTitle(s.title)}</div>
              <div className="mt-0.5 truncate text-[12px] text-white/50">{s.title}</div>
            </div>
          </div>
          <Link to={href({ doc: next.id })} preventScrollReset className={`${circle} absolute right-0 z-10 hidden sm:flex`} aria-label="Next record">
            ›
          </Link>
        </div>

        <aside className="w-full shrink-0 overflow-y-auto rounded-2xl bg-[#262522] p-6 lg:w-[380px]">
          <div className="text-[12px] text-white/50">
            {recordKind(s)}
            {s.year ? ` · ${s.year}` : ""}
          </div>
          <h3 className="mt-1 font-['Instrument_Serif'] text-[28px] leading-[1.08]">{shortTitle(s.title)}</h3>
          {s.review && <p className="mt-4 text-[14px] leading-relaxed text-white/80">{cleanReview(s.review)}</p>}

          {ppl.length > 0 && (
            <div className="mt-6">
              <div className="mb-2 text-[12px] text-white/50">People in this record</div>
              <div className="space-y-1.5">
                {ppl.map((p) => {
                  const L = LINES[lineOfPerson.get(p.id) ?? "self"];
                  return (
                    <Link
                      key={p.id}
                      to={hrefFor(p.id)}
                      preventScrollReset
                      className="flex items-center gap-3 rounded-xl bg-white/[0.06] px-3 py-2.5 text-[14px] hover:bg-white/10"
                    >
                      <span className="h-2 w-2 rounded-full" style={{ background: L.color }} />
                      {p.name}
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {s.transcription && (
            <p className="mt-6 text-[12px] leading-relaxed text-white/45">
              Transcription by a second reader working blind from the image, checked against our own reading. Uncertain letters are
              marked.
            </p>
          )}
          {isPublicRecordUrl(s.url) && (
            <a href={s.url} target="_blank" rel="noreferrer" className="mt-4 inline-block text-[13px] text-white/80 underline decoration-white/30 underline-offset-2">
              Open the original
            </a>
          )}
        </aside>
      </div>
    </div>
  );
}
