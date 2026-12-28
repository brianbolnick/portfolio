import { useEffect, useRef, useState } from "react";
import { Download } from "./icons";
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

/** Hand-crafted editorial cartographic diagram 1: Swabia & the Black Forest (1604–1878) */
function SwabiaBlackForestDiagram() {
  return (
    <figure className="my-12">
      <svg viewBox="0 0 680 310" className="mx-auto w-full max-w-2xl overflow-visible">
        {/* Rhine & Neckar Rivers */}
        <path
          d="M 110 295 Q 115 190 128 115 Q 136 60 152 20"
          fill="none"
          stroke="#B8CDD4"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <text x="84" y="84" fill="#5D7B84" fontSize="11" fontStyle="italic" fontFamily="Georgia, serif">
          Rhine River
        </text>

        <path
          d="M 380 265 Q 392 185 430 125 Q 462 74 510 30"
          fill="none"
          stroke="#C5D6DC"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <text x="446" y="70" fill="#5D7B84" fontSize="11" fontStyle="italic" fontFamily="Georgia, serif">
          Neckar Valley
        </text>

        {/* Black Forest Ridge Trees */}
        {[
          [215, 130],
          [232, 145],
          [250, 122],
          [268, 165],
          [242, 188],
          [285, 140],
        ].map(([tx, ty], idx) => (
          <g key={idx} transform={`translate(${tx}, ${ty})`} stroke="#6B7E78" strokeWidth="1" fill="none">
            <path d="M 0 -8 L -4 2 L 4 2 Z" />
            <path d="M 0 2 L 0 6" />
          </g>
        ))}
        <text
          x="248"
          y="214"
          textAnchor="middle"
          fill="#6B756E"
          fontSize="11.5"
          fontStyle="italic"
          fontFamily="Georgia, serif"
        >
          Schwarzwald (Black Forest)
        </text>

        {/* Parish road connecting Weigheim -> Aixheim -> Dotternhausen */}
        <path
          d="M 150 188 Q 260 198 372 212 L 418 176 L 478 142"
          fill="none"
          stroke="#8C7B6B"
          strokeWidth="1.4"
          strokeDasharray="4 3"
        />

        {/* Villages */}
        {[
          { x: 136, y: 112, name: "Kürzell", sub: "Wachenheim, Kempf, Kopff (1675–1825)", align: "start" as const, dx: 10, dy: 4 },
          { x: 150, y: 188, name: "Grafenhausen", sub: "Holler, Fleig, Küenz, Kurz (1668–1878)", align: "start" as const, dx: 10, dy: 4 },
          { x: 372, y: 212, name: "Weigheim", sub: "Bertsche & Held (1630–1825)", align: "middle" as const, dx: 0, dy: 22 },
          { x: 418, y: 176, name: "Aixheim", sub: "Pfriender & Gülden (1708–1873)", align: "start" as const, dx: 10, dy: 5 },
          { x: 478, y: 142, name: "Dotternhausen", sub: "Jacobus Effinger (c. 1604–1684)", align: "start" as const, dx: 10, dy: 4 },
        ].map((v) => (
          <g key={v.name}>
            <circle cx={v.x} cy={v.y} r="5.5" fill="#FAF9F5" stroke="#8B5E3C" strokeWidth="2" />
            <circle cx={v.x} cy={v.y} r="2.2" fill="#8B5E3C" />
            <text
              x={v.x + v.dx}
              y={v.y + v.dy}
              textAnchor={v.align}
              fill="#1D1C1A"
              fontSize="15"
              fontFamily="'Instrument Serif', Georgia, serif"
            >
              {v.name}
            </text>
            <text
              x={v.x + v.dx}
              y={v.y + v.dy + 14}
              textAnchor={v.align}
              fill="#6B675E"
              fontSize="10.5"
              fontFamily="'Inter', sans-serif"
            >
              {v.sub}
            </text>
          </g>
        ))}

        {/* Scale bar & Compass Rose */}
        <g transform="translate(86, 266)">
          <line x1="0" y1="0" x2="88" y2="0" stroke="#3D3A34" strokeWidth="1.2" />
          <line x1="0" y1="-4" x2="0" y2="4" stroke="#3D3A34" strokeWidth="1.2" />
          <line x1="88" y1="-4" x2="88" y2="4" stroke="#3D3A34" strokeWidth="1.2" />
          <text x="44" y="-7" textAnchor="middle" fill="#3D3A34" fontSize="11" fontStyle="italic" fontFamily="Georgia, serif">
            25 miles
          </text>
        </g>
        <g transform="translate(612, 248)">
          <circle cx="0" cy="0" r="14" fill="none" stroke="#5C584F" strokeWidth="1" />
          <path d="M 0 -18 L 3 0 L 0 -4 L -3 0 Z" fill="#3D3A34" />
          <text x="0" y="-22" textAnchor="middle" fill="#3D3A34" fontSize="11" fontFamily="Georgia, serif">
            N
          </text>
        </g>
      </svg>
      <figcaption
        style={{ fontFamily: "Georgia, serif" }}
        className="mx-auto mt-2 max-w-md text-center text-[14px] italic leading-relaxed text-[#3D666E]"
      >
        Across Baden and Württemberg, five Catholic parishes preserved three centuries of Pfriender, Gülden, Bertsche,
        Effinger, Holler, Küenz, and Wachenheim records before emigration in 1873–1882.
      </figcaption>
    </figure>
  );
}

/** Hand-crafted editorial cartographic diagram 2: Western Sicily to Palermo Harbor (1740–1921) */
function WesternSicilyDiagram() {
  return (
    <figure className="my-12">
      <svg viewBox="0 0 680 280" className="mx-auto w-full max-w-2xl overflow-visible">
        {/* Stylized Western Sicilian Coastline */}
        <path
          d="M 610 195 Q 520 188 430 205 Q 320 225 205 210 Q 130 195 108 148 Q 102 105 152 78 Q 230 58 310 74 Q 375 88 432 68 Q 505 56 595 82"
          fill="#F3F0E6"
          stroke="#9EAAB0"
          strokeWidth="1.6"
        />
        <text x="275" y="42" fill="#5D7B84" fontSize="11.5" fontStyle="italic" fontFamily="Georgia, serif">
          Tyrrhenian Sea (departures to New York &amp; Philadelphia, 1914 &amp; 1921)
        </text>

        {/* Overland road from Campobello & Castelvetrano to Palermo */}
        <path
          d="M 192 184 L 228 172 Q 320 132 426 98 L 444 74"
          fill="none"
          stroke="#8C7B6B"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
        {/* Sea voyage arrow from Palermo */}
        <path
          d="M 444 70 Q 380 24 210 28"
          fill="none"
          stroke="#5D7B84"
          strokeWidth="1.4"
          strokeDasharray="3 3"
        />

        {[
          { x: 192, y: 184, name: "Campobello di Mazara", sub: "La Rosa & Indelicato (1795–1914)", dx: -8, dy: 22, anchor: "middle" as const },
          { x: 236, y: 168, name: "Castelvetrano", sub: "Aguglitta & Scirica (1740–1842)", dx: 12, dy: 6, anchor: "start" as const },
          { x: 426, y: 102, name: "Parco (Altofonte)", sub: "Giuseppe & Andrew Pileri (1880–1921)", dx: 12, dy: 5, anchor: "start" as const },
          { x: 444, y: 74, name: "Port of Palermo", sub: "S.S. Hamburg (1914) & S.S. Argentina (1921)", dx: 12, dy: -4, anchor: "start" as const },
        ].map((v) => (
          <g key={v.name}>
            <circle cx={v.x} cy={v.y} r="5.5" fill="#FAF9F5" stroke="#87534C" strokeWidth="2" />
            <circle cx={v.x} cy={v.y} r="2.2" fill="#87534C" />
            <text
              x={v.x + v.dx}
              y={v.y + v.dy}
              textAnchor={v.anchor}
              fill="#1D1C1A"
              fontSize="15"
              fontFamily="'Instrument Serif', Georgia, serif"
            >
              {v.name}
            </text>
            <text
              x={v.x + v.dx}
              y={v.y + v.dy + 13}
              textAnchor={v.anchor}
              fill="#6B675E"
              fontSize="10.5"
              fontFamily="'Inter', sans-serif"
            >
              {v.sub}
            </text>
          </g>
        ))}
      </svg>
      <figcaption
        style={{ fontFamily: "Georgia, serif" }}
        className="mx-auto mt-2 max-w-md text-center text-[14px] italic leading-relaxed text-[#3D666E]"
      >
        From the stone quarries of Campobello di Mazara and hillside Parco above Palermo, both Sicilian branches sailed
        out of Palermo Harbor between 1914 and 1921.
      </figcaption>
    </figure>
  );
}

/** Hand-crafted editorial diagram 3: Brooklyn, Queens & Long Island Convergence (1886–2017) */
function NewYorkLongIslandDiagram() {
  return (
    <figure className="my-12">
      <svg viewBox="0 0 680 265" className="mx-auto w-full max-w-2xl overflow-visible">
        {/* Stylized East River + Long Island Spine */}
        <path
          d="M 75 160 Q 130 140 180 128 Q 290 102 455 86 Q 555 78 635 68 Q 610 122 490 148 Q 340 176 190 212 Q 130 222 105 198 Z"
          fill="#F3F0E6"
          stroke="#9EAAB0"
          strokeWidth="1.5"
        />
        {/* Manhattan Island */}
        <path d="M 65 135 Q 88 85 112 68 Q 124 80 96 142 Z" fill="#F3F0E6" stroke="#9EAAB0" strokeWidth="1.5" />

        <path
          d="M 92 108 L 166 154 L 224 140 L 318 142 L 392 102 L 432 118 L 592 94"
          fill="none"
          stroke="#8C7B6B"
          strokeWidth="1.3"
          strokeDasharray="4 3"
        />

        {[
          { x: 92, y: 108, name: "Manhattan", sub: "Rubin & Ida Bolnick", dy: -12 },
          { x: 166, y: 154, name: "Bushwick & Ward 16", sub: "Cook St., Troutman St.", dy: 20 },
          { x: 155, y: 196, name: "Midwood", sub: "E. 3rd St. & 380 Ave P", dy: 18 },
          { x: 232, y: 136, name: "Middle Village", sub: "79th Pl. & 82nd St. (3 blocks)", dy: -14 },
          { x: 318, y: 146, name: "Elmont & Hempstead", sub: "Pileri machine shop", dy: 20 },
          { x: 392, y: 96, name: "Glen Cove", sub: "Bolnick family", dy: -12 },
          { x: 444, y: 120, name: "Jericho", sub: "Pfriender family", dy: 19 },
          { x: 592, y: 94, name: "Calverton", sub: "National Cemetery", dy: -12 },
        ].map((v) => (
          <g key={v.name}>
            <circle cx={v.x} cy={v.y} r="4.8" fill="#FAF9F5" stroke="#46657A" strokeWidth="2" />
            <text
              x={v.x}
              y={v.y + v.dy}
              textAnchor="middle"
              fill="#1D1C1A"
              fontSize="13.5"
              fontFamily="'Instrument Serif', Georgia, serif"
            >
              {v.name}
            </text>
            <text
              x={v.x}
              y={v.y + v.dy + 12}
              textAnchor="middle"
              fill="#6B675E"
              fontSize="9.5"
              fontFamily="'Inter', sans-serif"
            >
              {v.sub}
            </text>
          </g>
        ))}
      </svg>
      <figcaption
        style={{ fontFamily: "Georgia, serif" }}
        className="mx-auto mt-2 max-w-md text-center text-[14px] italic leading-relaxed text-[#3D666E]"
      >
        Four European immigrant streams converged within miles of one another across Brooklyn, Middle Village, and
        Nassau County.
      </figcaption>
    </figure>
  );
}

const CHAPTERS = [
  { id: "chap-1", label: "Chapter 1", title: "Four Centuries in Swabia & the Black Forest" },
  { id: "chap-2", label: "Chapter 2", title: "Stone Masons of Campobello & Soldiers of Altofonte" },
  { id: "chap-3", label: "Chapter 3", title: "From Gelvonai & Wilkomir to the Emerald Beauty Shop" },
  { id: "chap-4", label: "Chapter 4", title: "Cook Street Wool Winders to Avenue P" },
];

export function SummaryBookView({
  data,
  onSelectPerson,
  onOpenArtifactFile,
}: SummaryBookViewProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [activeChapter, setActiveChapter] = useState(0);
  const [activeNote, setActiveNote] = useState<number | null>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      const nodes = CHAPTERS.map((c) => document.getElementById(c.id));
      let idx = 0;
      nodes.forEach((n, i) => {
        if (n && n.getBoundingClientRect().top < window.innerHeight * 0.45) {
          idx = i;
        }
      });
      setActiveChapter(idx);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const prefix = (rel: string) => {
    // Match whichever prefix (/agy-tree/evidence/... or /evidence/...) is used in data
    const sample = Object.values(data.people)
      .flatMap((p) => p.media || [])
      .find((m) => m.file.endsWith(rel));
    return sample ? sample.file : `/agy-tree/evidence/${rel}`;
  };

  return (
    <div
      ref={scrollRef}
      onClick={() => setActiveNote(null)}
      className="relative h-full w-full overflow-y-auto bg-[#FAF9F5] px-6 pb-32 pt-24 print:overflow-visible print:bg-white print:p-0"
    >
      {/* Left-Edge Chapter Tick-Mark Progress Rail (matches Tyler Beauchamp's Summary rail!) */}
      <nav
        aria-label="Chapters"
        className="fixed left-6 top-1/2 z-20 hidden -translate-y-1/2 flex-col gap-3 print:hidden lg:flex"
      >
        {CHAPTERS.map((ch, idx) => (
          <button
            key={ch.id}
            onClick={() => document.getElementById(ch.id)?.scrollIntoView({ behavior: "smooth" })}
            title={`${ch.label}: ${ch.title}`}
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
              {ch.label}
            </span>
          </button>
        ))}
      </nav>

      {/* Book Monograph Column */}
      <div className="mx-auto max-w-[650px] text-[#1F1E1B]">
        {/* Monograph Title Page */}
        <header className="mb-16 border-b border-black/[0.08] pb-12 text-center">
          <div
            style={{ fontFamily: "Georgia, serif" }}
            className="text-sm italic text-[#3D666E]"
          >
            Thirteen generations across Lithuania, Poland, Hungary, Baden, Württemberg, Switzerland, Sicily, Emilia-Romagna, and New York
          </div>
          <h1
            style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
            className="mt-3 text-5xl leading-[1.05] text-[#1D1C1A] sm:text-6xl"
          >
            {data.title}
          </h1>
          <p className="mx-auto mt-4 max-w-md text-xs text-[#6B675E]">
            Compiled from {data.stats.total_sources} civil, parish, immigration, census, military, and cemetery records
            spanning c. 1604 to the present.
          </p>
        </header>

        {/* CHAPTER 1: PFRIENDER, HOLLER & SWABIA */}
        <section id="chap-1" className="mb-20 scroll-mt-20">
          <div
            style={{ fontFamily: "Georgia, serif" }}
            className="text-center text-sm italic text-[#3D666E]"
          >
            Pfriender, Holler &amp; Reissmann — Chapter 1 (1604–2017)
          </div>
          <h2
            style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
            className="mt-1.5 text-center text-4xl leading-tight text-[#1D1C1A]"
          >
            Four Centuries in Swabia &amp; the Black Forest
          </h2>

          <div
            style={{ fontFamily: "Georgia, serif" }}
            className="mt-8 space-y-5 text-[17.5px] leading-[1.78] text-[#262420]"
          >
            <p>
              In March 1684, the parish priest of Dotternhausen dipped his quill in iron-gall ink to record the burial of{" "}
              <button onClick={() => onSelectPerson("A-6204")} className="underline decoration-[#B5AFA4] underline-offset-4 hover:decoration-[#1D1C1A]">
                Jacobus Effinger
              </button>
              , an octogenarian born around 1604 while Shakespeare was still writing in London. The Latin entry notes that
              he had lived <em>inter multas calamitates</em>—amid many calamities—having survived the entire Thirty
              Years&rsquo; War (1618–1648), which emptied half the villages of Württemberg, before spending his final
              years cared for by his son Gallus.
              <Footnote num={1} sourceId="S-0080" data={data} activeNote={activeNote} setActiveNote={setActiveNote} />
            </p>

            <figure className="my-9">
              <button
                onClick={() => onOpenArtifactFile(prefix("parish/A6204-jacobus-effinger-dotternhausen-1684-burial.jpg"))}
                className="block w-full overflow-hidden rounded-lg border border-black/10 bg-white p-2 shadow-sm transition hover:shadow-md"
              >
                <img
                  src={prefix("parish/A6204-jacobus-effinger-dotternhausen-1684-burial.jpg")}
                  alt="1684 burial of Jacobus Effinger"
                  className="max-h-72 w-full rounded object-cover"
                />
              </button>
              <figcaption className="mt-2.5 text-center text-[14px] italic text-[#3D666E]">
                Dotternhausen burial register, March 12, 1684: Jacobus Effinger, octogenarian, earliest documented
                ancestor in the tree (10th great-grandfather).
              </figcaption>
            </figure>

            <p>
              Across the neighboring Swabian Catholic parishes of Aixheim and Weigheim, family ledgers trace farmers,
              weavers, shoemakers, and village judges down ten generations. When an April 1703 fire destroyed Aixheim&rsquo;s
              older church books, the new register begun in 1708 immediately captured Matthias Pfriender baptizing
              Georgius in March 1709 and Wilhelm Gülden baptizing Philipp Jacob in 1717.
              <Footnote num={2} sourceId="S-0071" data={data} activeNote={activeNote} setActiveNote={setActiveNote} />{" "}
              A century later, beside 6th great-uncle Georgius Gülden (born 1791), the Aixheim clerk wrote{" "}
              <em>Im russischen Feldzug todt geblieben</em>: killed in Napoleon&rsquo;s 1812 Russian campaign.
              <Footnote num={3} sourceId="S-0069" data={data} activeNote={activeNote} setActiveNote={setActiveNote} />
            </p>

            <SwabiaBlackForestDiagram />

            <p>
              In 1873, eighteen-year-old baker{" "}
              <button onClick={() => onSelectPerson("A-48")} className="underline decoration-[#B5AFA4] underline-offset-4 hover:decoration-[#1D1C1A]">
                Stephan Pfriender
              </button>{" "}
              followed the marginal note <em>nach Amerika</em> out of Aixheim to New York, marrying Ida Maier Juich in
              Manhattan in August 1880.
              <Footnote num={4} sourceId="S-0117" data={data} activeNote={activeNote} setActiveNote={setActiveNote} />{" "}
              Meanwhile, across the Upper Rhine in Grafenhausen and Kürzell, Baden—where Archdiocese of Freiburg
              registers trace the Holler, Fleig, Küenz, Sprang, Kurz, Wachenheim, Kempf, and Kopff families back to the
              1660s and 1670s—Rudolph Holler and Maria Magdalena Kurz married in November 1878 before sailing for New York.
              <Footnote num={5} sourceId="S-0046" data={data} activeNote={activeNote} setActiveNote={setActiveNote} />
            </p>

            <p>
              Their children Joseph Herman Pfriender and Anna Holler wed in Brooklyn in 1908, and on February 19, 1928,
              their son Andrew Pfriender married Genevieve Reissmann (daughter of Arthur Reissmann—son of Charles
              Reissmann and Swiss-born{" "}
              <button onClick={() => onSelectPerson("A-53")} className="underline decoration-[#B5AFA4] underline-offset-4 hover:decoration-[#1D1C1A]">
                Anna Maria Peterli
              </button>
              —and Jennie Finmann) with a reception at Bushwick&rsquo;s famous Trommers&rsquo; brewery hall.
              <Footnote num={6} sourceId="S-0035" data={data} activeNote={activeNote} setActiveNote={setActiveNote} />{" "}
              Their eldest son,{" "}
              <button onClick={() => onSelectPerson("A-6")} className="underline decoration-[#B5AFA4] underline-offset-4 hover:decoration-[#1D1C1A]">
                John Andrew Pfriender
              </button>{" "}
              (1928–2017), served as an Army Corporal in Korea with the 25th Infantry Division before rising to Vice
              President of Promotion for <em>Family Circle</em> and the <em>New York Times</em> Magazine Group.
              <Footnote num={7} sourceId="S-0004" data={data} activeNote={activeNote} setActiveNote={setActiveNote} />
            </p>
          </div>
        </section>

        <hr className="my-16 border-black/[0.08]" />

        {/* CHAPTER 2: LA ROSA & PILERI */}
        <section id="chap-2" className="mb-20 scroll-mt-20">
          <div
            style={{ fontFamily: "Georgia, serif" }}
            className="text-center text-sm italic text-[#3D666E]"
          >
            La Rosa &amp; Pileri — Chapter 2 (1740–1993)
          </div>
          <h2
            style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
            className="mt-1.5 text-center text-4xl leading-tight text-[#1D1C1A]"
          >
            Stone Masons of Campobello &amp; Soldiers of Altofonte
          </h2>

          <div
            style={{ fontFamily: "Georgia, serif" }}
            className="mt-8 space-y-5 text-[17.5px] leading-[1.78] text-[#262420]"
          >
            <p>
              In western Sicily&rsquo;s Trapani province, civil registers open in the 1820s on Strada Maestra in
              Campobello di Mazara, where master builder{" "}
              <button onClick={() => onSelectPerson("A-120")} className="underline decoration-[#B5AFA4] underline-offset-4 hover:decoration-[#1D1C1A]">
                Maestro Gioacchino La Rosa
              </button>{" "}
              (c. 1793–1855, born in Castelvetrano to master builder Mastro Gaspare La Rosa and Epifania Certa) and{" "}
              <button onClick={() => onSelectPerson("A-121")} className="underline decoration-[#B5AFA4] underline-offset-4 hover:decoration-[#1D1C1A]">
                Donna Marianna Tamburello
              </button>{" "}
              (c. 1791–1837, daughter of Campobello landowner Don Antonino Tamborello and Donna Vita Stallone) raised
              their family. Nearby in Castelvetrano, civil death entries reach back to the 1740s with Giuseppe Scirica
              and Anna Cragara, great-grandparents of Giuseppa Aguglitta, who married Giovanni La Rosa after an 1855
              Trapani tribunal rectified his late mother&rsquo;s given name.
              <Footnote num={8} sourceId="S-0136" data={data} activeNote={activeNote} setActiveNote={setActiveNote} />
            </p>

            <p>
              On May 13, 1914, five-year-old{" "}
              <button onClick={() => onSelectPerson("A-15")} className="underline decoration-[#B5AFA4] underline-offset-4 hover:decoration-[#1D1C1A]">
                Francesca La Rosa
              </button>{" "}
              (daughter of Gioacchino La Rosa and Domenica Indelicato) arrived at Ellis Island aboard the{" "}
              <em>S.S. Hamburg</em> from Palermo. Meanwhile,{" "}
              <button onClick={() => onSelectPerson("A-28")} className="underline decoration-[#B5AFA4] underline-offset-4 hover:decoration-[#1D1C1A]">
                Giuseppe Pileri
              </button>{" "}
              (born 1880 in Parco, now Altofonte, to Andrea Pileri and Concetta Terranova) served in the Italian Army and
              worked as a shoemaker in Ravenna, Emilia-Romagna, where he married Ravenna native{" "}
              <button onClick={() => onSelectPerson("A-29")} className="underline decoration-[#B5AFA4] underline-offset-4 hover:decoration-[#1D1C1A]">
                Giuseppina Maria Francesca Baroncelli
              </button>{" "}
              (daughter of Gaetano Baroncelli and fruit seller Giulia Vernocchi) on April 17, 1906 before returning to
              Parco. On his seventeenth birthday—January 24, 1921—
              <button onClick={() => onSelectPerson("A-14")} className="underline decoration-[#B5AFA4] underline-offset-4 hover:decoration-[#1D1C1A]">
                Andrea (Andrew) Pileri
              </button>{" "}
              stepped off the <em>S.S. Argentina</em> in New York, followed in February by Giuseppe and in July by
              Giuseppina aboard the <em>S.S. Pesaro</em>.
              <Footnote num={9} sourceId="S-0137" data={data} activeNote={activeNote} setActiveNote={setActiveNote} />
            </p>

            <div className="my-9 grid grid-cols-2 gap-4">
              <button
                onClick={() => onOpenArtifactFile(prefix("portraits/A28-giuseppe-pileri-portrait.jpg"))}
                className="overflow-hidden rounded-lg border border-black/10 bg-white p-2 text-left shadow-sm hover:shadow-md"
              >
                <img
                  src={prefix("portraits/A28-giuseppe-pileri-portrait.jpg")}
                  alt="Giuseppe Pileri in Italian military uniform"
                  className="h-56 w-full rounded object-cover object-top"
                />
                <div className="mt-2 text-center text-xs italic text-[#3D666E]">
                  Giuseppe Pileri (1880–1971) in Sicily
                </div>
              </button>
              <button
                onClick={() => onOpenArtifactFile(prefix("portraits/A15-francesca-larosa-portrait.jpg"))}
                className="overflow-hidden rounded-lg border border-black/10 bg-white p-2 text-left shadow-sm hover:shadow-md"
              >
                <img
                  src={prefix("portraits/A15-francesca-larosa-portrait.jpg")}
                  alt="Francesca La Rosa"
                  className="h-56 w-full rounded object-cover object-top"
                />
                <div className="mt-2 text-center text-xs italic text-[#3D666E]">
                  Francesca La Rosa (1909–1993)
                </div>
              </button>
            </div>

            <WesternSicilyDiagram />

            <p>
              Andrew and Francesca married in Brooklyn in August 1928. Andrew went on to build his own tool-and-die
              machine shop in Hempstead/Elmont while his father Giuseppe operated an aviation band saw nearby at age 70.
              After Andrew and Francesca divorced, Francesca resumed her maiden name La Rosa—cross-referenced on her
              WWII Alien Registration file—and lived on 82nd Street in Middle Village with her mother Domenica and her
              musical-comedy musician brother Peter, just three blocks from John Pfriender&rsquo;s home on 79th Place.
              <Footnote num={10} sourceId="S-0026" data={data} activeNote={activeNote} setActiveNote={setActiveNote} />
            </p>
          </div>
        </section>

        <hr className="my-16 border-black/[0.08]" />

        {/* CHAPTER 3: BOLNICK & GROSS */}
        <section id="chap-3" className="mb-20 scroll-mt-20">
          <div
            style={{ fontFamily: "Georgia, serif" }}
            className="text-center text-sm italic text-[#3D666E]"
          >
            Bolnick, Strashunsky &amp; Gross — Chapter 3 (1840–2009)
          </div>
          <h2
            style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
            className="mt-1.5 text-center text-4xl leading-tight text-[#1D1C1A]"
          >
            From Gelvonai &amp; Wilkomir to the Emerald Beauty Shop
          </h2>

          <div
            style={{ fontFamily: "Georgia, serif" }}
            className="mt-8 space-y-5 text-[17.5px] leading-[1.78] text-[#262420]"
          >
            <p>
              Family memory placed the Bolnick line somewhere near Poland—a natural recollection for a region whose
              borders shifted repeatedly between the Russian Empire, interwar Poland, and Lithuania. On December 4,
              1900, twenty-one-year-old{" "}
              <button onClick={() => onSelectPerson("A-16")} className="underline decoration-[#B5AFA4] underline-offset-4 hover:decoration-[#1D1C1A]">
                Rubin Bolnick
              </button>{" "}
              arrived at Ellis Island aboard the <em>S.S. Weimar</em> from &ldquo;Yelwann&rdquo;—the shtetl of Gelvonai
              in Ukmerge (Wilkomir) district north of Vilnius—a voyage date he swore to again on his May 23, 1906 New
              York naturalization petition. When Rubin died in 1950, he was laid to rest in the{" "}
              <em>Wilkomirer Progressive Young Mens</em> society plot at Mount Zion Cemetery under the Hebrew inscription{" "}
              <em>Reuvin, son of Shmuel</em>, matching the 1877 Ukmerge Jewish box-tax roll naming Shimel Movsha Balnik.
              <Footnote num={11} sourceId="S-0130" data={data} activeNote={activeNote} setActiveNote={setActiveNote} />
            </p>

            <p>
              Rubin worked in a Manhattan print shop and married{" "}
              <button onClick={() => onSelectPerson("A-17")} className="underline decoration-[#B5AFA4] underline-offset-4 hover:decoration-[#1D1C1A]">
                Ida Strashunsky
              </button>{" "}
              (daughter of Eli Strashunsky and Miriam Cohen), who died in August 1923 a day after turning forty-two.
              Their son{" "}
              <button onClick={() => onSelectPerson("A-8")} className="underline decoration-[#B5AFA4] underline-offset-4 hover:decoration-[#1D1C1A]">
                Max Bolnick
              </button>{" "}
              built Brooklyn&rsquo;s Emerald Beauty Shop and in June 1928 married{" "}
              <button onClick={() => onSelectPerson("A-9")} className="underline decoration-[#B5AFA4] underline-offset-4 hover:decoration-[#1D1C1A]">
                Florence &ldquo;Flora&rdquo; Gross
              </button>
              , daughter of garment cloak operator{" "}
              <button onClick={() => onSelectPerson("A-18")} className="underline decoration-[#B5AFA4] underline-offset-4 hover:decoration-[#1D1C1A]">
                Jacob Gross
              </button>{" "}
              (who had arrived in New York around 1886, son of Sam Gross and Marie Grossinger) and{" "}
              <button onClick={() => onSelectPerson("A-19")} className="underline decoration-[#B5AFA4] underline-offset-4 hover:decoration-[#1D1C1A]">
                Lena Bleier
              </button>
              .
              <Footnote num={12} sourceId="S-0126" data={data} activeNote={activeNote} setActiveNote={setActiveNote} />
            </p>

            <div className="my-9 grid grid-cols-3 gap-3">
              {[
                { file: prefix("portraits/A18-jacob-gross-portrait.jpg"), cap: "Jacob Gross, c. 1900" },
                { file: prefix("portraits/A19-lena-bleier-gross-portrait.jpg"), cap: "Lena Bleier Gross" },
                { file: prefix("portraits/A9-florence-gross-portrait.jpg"), cap: "Florence 'Flora' Gross" },
              ].map((item) => (
                <button
                  key={item.cap}
                  onClick={() => onOpenArtifactFile(item.file)}
                  className="overflow-hidden rounded-lg border border-black/10 bg-white p-2 shadow-sm hover:shadow-md"
                >
                  <img src={item.file} alt={item.cap} className="h-40 w-full rounded object-contain bg-[#F7F5EE]" />
                  <div className="mt-2 text-center text-xs italic text-[#3D666E]">{item.cap}</div>
                </button>
              ))}
            </div>
          </div>
        </section>

        <hr className="my-16 border-black/[0.08]" />

        {/* CHAPTER 4: STONE & HERMAN */}
        <section id="chap-4" className="mb-12 scroll-mt-20">
          <div
            style={{ fontFamily: "Georgia, serif" }}
            className="text-center text-sm italic text-[#3D666E]"
          >
            Stone, Citrenberg, Cohen &amp; Herman — Chapter 4 (1847–1977)
          </div>
          <h2
            style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
            className="mt-1.5 text-center text-4xl leading-tight text-[#1D1C1A]"
          >
            Cook Street Wool Winders to Avenue P
          </h2>

          <div
            style={{ fontFamily: "Georgia, serif" }}
            className="mt-8 space-y-5 text-[17.5px] leading-[1.78] text-[#262420]"
          >
            <p>
              At the turn of the twentieth century,{" "}
              <button onClick={() => onSelectPerson("A-40")} className="underline decoration-[#B5AFA4] underline-offset-4 hover:decoration-[#1D1C1A]">
                Solomon Stone
              </button>{" "}
              (1847–1923) and his wife{" "}
              <button onClick={() => onSelectPerson("A-41")} className="underline decoration-[#B5AFA4] underline-offset-4 hover:decoration-[#1D1C1A]">
                Esther Citrenberg
              </button>
              —carrying a rare Polish-Jewish surname concentrated between Warsaw, Lublin, and Siedlce—lived on Cook
              Street in Brooklyn&rsquo;s 16th Ward, where sixty-three-year-old Solomon still worked as a wool winder in
              the 1910 census.
              <Footnote num={13} sourceId="S-0121" data={data} activeNote={activeNote} setActiveNote={setActiveNote} />
            </p>

            <p>
              Their son{" "}
              <button onClick={() => onSelectPerson("A-20")} className="underline decoration-[#B5AFA4] underline-offset-4 hover:decoration-[#1D1C1A]">
                Max Stone
              </button>{" "}
              (1871–1938), a Brooklyn restaurant waiter, married Russian-born Anna Cohen (daughter of Benjamin Cohen and
              Gische Blum) on September 1, 1895. Their youngest son,{" "}
              <button onClick={() => onSelectPerson("A-10")} className="underline decoration-[#B5AFA4] underline-offset-4 hover:decoration-[#1D1C1A]">
                Joseph Stone
              </button>{" "}
              (1902–1977), married{" "}
              <button onClick={() => onSelectPerson("A-11")} className="underline decoration-[#B5AFA4] underline-offset-4 hover:decoration-[#1D1C1A]">
                Rose Herman
              </button>{" "}
              (born October 23, 1903 in Manhattan to Yechiel Hillel Herman and Anna Finkelstein) in April 1927 and
              worked 60 hours a week driving a New York City taxicab from 380 Avenue P in Midwood—just blocks from East
              3rd Street where{" "}
              <button onClick={() => onSelectPerson("A-4")} className="underline decoration-[#B5AFA4] underline-offset-4 hover:decoration-[#1D1C1A]">
                Charles Bolnick
              </button>{" "}
              grew up.
              <Footnote num={14} sourceId="S-0020" data={data} activeNote={activeNote} setActiveNote={setActiveNote} />
            </p>

            <NewYorkLongIslandDiagram />
          </div>
        </section>
      </div>

      {/* Bottom-Right Print / PDF Pill */}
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
