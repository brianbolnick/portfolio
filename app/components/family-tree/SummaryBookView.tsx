import { useEffect, useMemo, useRef, useState } from "react";
import { Download } from "./icons";
import { formatLifeSpan } from "./helpers";
import type { FamilyDataset } from "./types";

interface SummaryBookViewProps {
  data: FamilyDataset;
  onSelectPerson: (id: string) => void;
  onOpenArtifactFile: (file: string) => void;
}

interface FootnoteChipProps {
  num: number;
  sourceId: string;
  data: FamilyDataset;
  activeNote: number | null;
  setActiveNote: (n: number | null) => void;
}

function Footnote({ num, sourceId, data, activeNote, setActiveNote }: FootnoteChipProps) {
  const src = data.sources[sourceId];
  if (!src) return null;
  const isOpen = activeNote === num;
  return (
    <span className="relative inline-block">
      <button
        onClick={(e) => {
          e.stopPropagation();
          setActiveNote(isOpen ? null : num);
        }}
        className="ml-0.5 align-super font-sans text-[11px] font-medium text-[#3D666E] hover:underline"
      >
        {num}
      </button>
      {isOpen && (
        <span
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-6 left-1/2 z-30 w-72 -translate-x-1/2 rounded-2xl border border-black/10 bg-white p-3.5 text-left font-sans text-xs leading-relaxed text-[#2B2926] shadow-xl"
        >
          <span className="block font-semibold text-[#1D1C1A]">{src.title}</span>
          {src.repository && <span className="mt-0.5 block text-[11px] text-[#7A756C]">{src.repository}</span>}
          <span className="mt-1 block text-[#4F4B44]">{src.citation}</span>
        </span>
      )}
    </span>
  );
}

// Book view built from data.chapters: one chapter per grandparent line, oldest generation
// first. Every sentence comes from a graded event in the consolidated archive and carries
// its source as a footnote. Layout adapted from agy's monograph view.
export function SummaryBookView({ data, onSelectPerson }: SummaryBookViewProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [activeChapter, setActiveChapter] = useState(0);
  const [activeNote, setActiveNote] = useState<number | null>(null);
  const chapters = data.chapters || [];

  // Number footnotes in reading order, one number per source per chapter.
  const notes = useMemo(() => {
    let n = 0;
    return chapters.map((ch) => {
      const seen = new Map<string, number>();
      for (const e of ch.entries)
        for (const st of e.sentences)
          for (const sid of st.sources) if (!seen.has(sid) && data.sources[sid]) seen.set(sid, ++n);
      return seen;
    });
  }, [chapters, data.sources]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      let idx = 0;
      chapters.forEach((c, i) => {
        const n = document.getElementById(`chap-${c.id}`);
        if (n && n.getBoundingClientRect().top < window.innerHeight * 0.45) idx = i;
      });
      setActiveChapter(idx);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [chapters]);

  const deepest = Math.max(0, ...Object.values(data.people).map((p) => p.generation));

  return (
    <div
      ref={scrollRef}
      onClick={() => setActiveNote(null)}
      className="relative h-full w-full overflow-y-auto bg-[#FAF9F5] px-6 pb-32 pt-24 print:overflow-visible print:bg-white print:p-0"
    >
      <nav
        aria-label="Chapters"
        className="fixed left-6 top-1/2 z-20 hidden -translate-y-1/2 flex-col gap-3 print:hidden lg:flex"
      >
        {chapters.map((ch, idx) => (
          <button
            key={ch.id}
            onClick={() => document.getElementById(`chap-${ch.id}`)?.scrollIntoView({ behavior: "smooth" })}
            title={ch.title}
            className="group flex items-center gap-2.5 py-0.5 text-left"
          >
            <span
              className={`block h-[2px] rounded-full transition-all ${
                activeChapter === idx ? "w-5 bg-[#1D1C1A]" : "w-2.5 bg-[#BDB7AC] group-hover:w-4 group-hover:bg-[#6B675E]"
              }`}
            />
            <span
              className={`text-[11px] transition-opacity ${
                activeChapter === idx ? "font-medium text-[#1D1C1A] opacity-100" : "text-[#7A756C] opacity-0 group-hover:opacity-100"
              }`}
            >
              Chapter {idx + 1}
            </span>
          </button>
        ))}
      </nav>

      <div className="mx-auto max-w-[650px] text-[#1F1E1B]">
        <header className="mb-16 border-b border-black/[0.08] pb-12 text-center">
          <h1
            style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
            className="text-5xl leading-[1.05] text-[#1D1C1A] sm:text-6xl"
          >
            {data.title}
          </h1>
          <p className="mx-auto mt-4 max-w-md text-xs text-[#6B675E]">
            {Object.keys(data.people).length} ancestors in {deepest} generations, from {data.stats.total_sources} sources.
            Sentences marked probable or lead are not yet confirmed by an original record.
          </p>
        </header>

        {chapters.map((ch, ci) => (
          <section key={ch.id} id={`chap-${ch.id}`} className="mb-20 scroll-mt-20">
            <div style={{ fontFamily: "Georgia, serif" }} className="text-center text-sm italic text-[#3D666E]">
              Chapter {ci + 1}
              {ch.span ? `, ${ch.span}` : ""}
            </div>
            <h2
              style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
              className="mt-1.5 text-center text-4xl leading-tight text-[#1D1C1A]"
            >
              {ch.title}
            </h2>
            <div
              style={{ fontFamily: "Georgia, serif" }}
              className="mt-8 space-y-6 text-[17px] leading-[1.72] text-[#262420]"
            >
              {ch.entries.map((e) => {
                const person = data.people[e.person_id];
                if (!person) return null;
                const span = formatLifeSpan(person);
                return (
                  <div key={e.person_id}>
                    <button
                      onClick={() => onSelectPerson(person.id)}
                      className="text-left font-sans text-[15px] font-semibold text-[#1D1C1A] underline decoration-[#B5AFA4] underline-offset-4 hover:decoration-[#1D1C1A]"
                    >
                      {person.name}
                    </button>
                    {span && <span className="ml-2 font-sans text-xs text-[#7A756C]">{span}</span>}
                    <p className="mt-1">
                      {e.sentences.map((st, si) => (
                        <span key={si}>
                          {st.text.replace(/\.$/, "")}
                          {st.confidence !== "proven" && (
                            <span className="font-sans text-[12px] text-[#8A867C]">
                              {" "}
                              ({st.confidence === "probable" ? "probable" : "lead"})
                            </span>
                          )}
                          .
                          {st.sources.map((sid) =>
                            notes[ci].get(sid) ? (
                              <Footnote
                                key={sid}
                                num={notes[ci].get(sid)!}
                                sourceId={sid}
                                data={data}
                                activeNote={activeNote}
                                setActiveNote={setActiveNote}
                              />
                            ) : null,
                          )}{" "}
                        </span>
                      ))}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <div className="fixed bottom-5 right-5 z-20 print:hidden">
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-white/92 px-4 py-2 text-xs font-medium text-[#1D1C1A] shadow-[0_8px_28px_rgba(24,22,18,0.08)] backdrop-blur-md transition hover:bg-white"
        >
          <Download className="h-3.5 w-3.5 text-[#5C584F]" />
          <span>Print / PDF</span>
        </button>
      </div>
    </div>
  );
}
