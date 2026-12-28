import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { ArtifactsGallery, ArtifactsIndex, ArtifactViewer } from "~/components/family/Artifacts";
import { FanChart } from "~/components/family/FanChart";
import { Lifespans } from "~/components/family/Lifespans";
import { MigrationMap } from "~/components/family/MigrationMap";
import { Pedigree } from "~/components/family/Pedigree";
import { PersonDrawer, type DrawerTab } from "~/components/family/PersonDrawer";
import { ERAS, PlacesMap } from "~/components/family/Places";
import { Summary } from "~/components/family/Summary";
import { ZoomCanvas } from "~/components/family/ZoomCanvas";
import { byId, EXPORTED, kinship, LINES, people, ROOT, sourceById, yearsLabel, type LineKey } from "~/components/family/model";

const TABS = [
  { key: "tree", label: "Tree" },
  { key: "records", label: "Records" },
  { key: "timeline", label: "Timeline" },
  { key: "places", label: "Places" },
  { key: "summary", label: "Summary" },
] as const;
type Tab = (typeof TABS)[number]["key"];

const pill = "pointer-events-auto rounded-full border border-black/5 bg-white/85 shadow-sm backdrop-blur";
const seg = (on: boolean) => `rounded-full px-3.5 py-1.5 ${on ? "bg-[#EDEAE4] text-[#24211D]" : "text-[#5E584F] hover:text-[#24211D]"}`;

export default function ClaudeTree() {
  const [params] = useSearchParams();
  const tab = (TABS.find((t) => t.key === params.get("tab"))?.key ?? "tree") as Tab;
  const person = byId.get(params.get("p") ?? "");
  const ptab = (["story", "family", "sources", "notes"].includes(params.get("ptab") ?? "") ? params.get("ptab") : "story") as DrawerTab;
  const doc = sourceById.get(params.get("doc") ?? "");
  const root = byId.get(params.get("root") ?? "")?.id ?? ROOT;
  const chart = params.get("chart") === "pedigree" ? "pedigree" : "fan";
  const depth = Math.min(9, Math.max(4, Number(params.get("g")) || (chart === "fan" ? 8 : 5)));
  const view = params.get("view");
  const era = ERAS.find((e) => e.key === params.get("era")) ?? ERAS[0];

  const href = useCallback(
    (over: Record<string, string | null>) => {
      const q = new URLSearchParams(params);
      for (const [k, v] of Object.entries(over)) {
        if (v === null) q.delete(k);
        else q.set(k, v);
      }
      if ("tab" in over) {
        q.delete("view");
        if (over.tab !== "records") q.delete("doc");
      }
      if ("p" in over && over.p !== null && !("ptab" in over)) q.delete("ptab");
      const s = q.toString();
      return s ? `?${s}` : "?";
    },
    [params],
  );
  const hrefFor = useCallback((id: string) => href({ p: id, doc: null }), [href]);

  return (
    <div className="fixed inset-0 z-40 overflow-hidden bg-[#F4F2ED] font-['Inter'] text-[#24211D]">
      <meta name="robots" content="noindex, nofollow" />
      <title>Bolnick family tree</title>
      <style>{CSS}</style>

      {tab === "tree" && (
        <ZoomCanvas
          fitKey={`${chart}-${root}-${depth}`}
          shift={!!person}
          controls={
            <>
              <div className={`${pill} flex items-center p-1 text-[13px]`}>
                {(["fan", "pedigree"] as const).map((c) => (
                  <Link key={c} to={href({ chart: c, g: null })} preventScrollReset className={seg(chart === c)}>
                    {c === "fan" ? "Fan" : "Pedigree"}
                  </Link>
                ))}
              </div>
              <div className={`${pill} hidden items-center gap-1 px-3 py-1.5 text-[13px] text-[#5E584F] md:flex`}>
                Generations
                {[4, 5, 6, 7, 8, 9].map((n) => (
                  <Link
                    key={n}
                    to={href({ g: String(n) })}
                    preventScrollReset
                    className={`w-5 text-center ${n === depth ? "font-semibold text-[#24211D]" : "hover:text-[#24211D]"}`}
                  >
                    {n}
                  </Link>
                ))}
              </div>
            </>
          }
        >
          {chart === "fan" ? (
            <FanChart root={root} depth={depth} selected={person?.id} hrefFor={hrefFor} />
          ) : (
            <Pedigree root={root} depth={Math.min(depth, 7)} selected={person?.id} hrefFor={hrefFor} />
          )}
        </ZoomCanvas>
      )}
      {tab === "records" && (view === "index" ? <ArtifactsIndex href={href} /> : <ArtifactsGallery href={href} />)}
      {tab === "timeline" && (
        <div className="absolute inset-0 overflow-y-auto px-5 pb-28 pt-24 sm:px-10">
          <div className="mx-auto max-w-6xl">
            <Lifespans selected={person?.id} hrefFor={hrefFor} />
          </div>
        </div>
      )}
      {tab === "places" &&
        (view === "time" ? (
          <div className="absolute inset-0 overflow-y-auto px-5 pb-28 pt-24 sm:px-10">
            <div className="mx-auto max-w-6xl">
              <MigrationMap selected={person?.id} hrefFor={hrefFor} />
            </div>
          </div>
        ) : (
          <ZoomCanvas
            fitKey={`places-${era.key}`}
            shift={!!person}
            controls={
              <div className={`${pill} hidden items-center p-1 text-[13px] sm:flex`}>
                {ERAS.map((e) => (
                  <Link key={e.key} to={href({ era: e.key })} preventScrollReset className={seg(e.key === era.key)}>
                    {e.label}
                  </Link>
                ))}
              </div>
            }
          >
            <PlacesMap era={era} hrefFor={hrefFor} />
          </ZoomCanvas>
        ))}
      {tab === "summary" && <Summary hrefFor={hrefFor} exported={EXPORTED} />}

      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 p-4">
        <Link to="?" className={`${pill} flex items-baseline gap-2 px-4 py-1.5`}>
          <span className="font-['Instrument_Serif'] text-[21px] italic leading-none">Family Tree</span>
          <span className="hidden text-[11px] text-[#8A8173] sm:inline">Work in progress</span>
        </Link>

        <div className="hidden md:block">
          {tab === "tree" && root === ROOT && <Legend />}
          {tab === "tree" && root !== ROOT && (
            <Link to={href({ root: null })} preventScrollReset className={`${pill} block px-4 py-1.5 text-[13px]`}>
              {byId.get(root)?.name}'s ancestors · Back to {byId.get(ROOT)?.name.split(" ")[0]}
            </Link>
          )}
          {tab === "records" && (
            <div className={`${pill} flex p-1 text-[13px]`}>
              <Link to={href({ view: null })} preventScrollReset className={seg(view !== "index")}>
                Gallery
              </Link>
              <Link to={href({ view: "index" })} preventScrollReset className={seg(view === "index")}>
                Index
              </Link>
            </div>
          )}
          {tab === "places" && (
            <div className={`${pill} flex p-1 text-[13px]`}>
              <Link to={href({ view: null })} preventScrollReset className={seg(view !== "time")}>
                Places
              </Link>
              <Link to={href({ view: "time" })} preventScrollReset className={seg(view === "time")}>
                Over time
              </Link>
            </div>
          )}
        </div>

        <SearchButton hrefFor={hrefFor} />
      </div>

      <nav className={`${pill} absolute bottom-5 left-5 z-20 flex p-1 text-[13px]`}>
        {TABS.map((t) => (
          <Link key={t.key} to={href({ tab: t.key })} preventScrollReset className={seg(t.key === tab)}>
            {t.label}
          </Link>
        ))}
      </nav>

      {person && <PersonDrawer p={person} tab={ptab} href={href} hrefFor={hrefFor} />}
      {tab === "records" && doc && <ArtifactViewer s={doc} href={href} hrefFor={(id) => href({ p: id, doc: null })} />}
    </div>
  );
}

function Legend() {
  return (
    <div className={`${pill} flex items-center gap-4 px-4 py-2 text-[12px] text-[#4A453E]`}>
      {(["bolnick", "stone", "pfriender", "pileri"] as LineKey[]).map((k) => (
        <span key={k} className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: LINES[k].color }} />
          {LINES[k].label}
        </span>
      ))}
      <span className="h-4 w-px bg-black/10" />
      <span className="flex items-center gap-1.5" title="Not yet checked against a record">
        <span
          className="h-3 w-4 rounded-sm border border-black/10"
          style={{ background: "repeating-linear-gradient(45deg,#E6E2DA 0 2.5px,#FBFAF6 2.5px 5px)" }}
        />
        Unproven
      </span>
    </div>
  );
}

function SearchButton({ hrefFor }: { hrefFor: (id: string) => string }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    if (open) {
      setQ("");
      setI(0);
      setTimeout(() => input.current?.focus(), 0);
    }
  }, [open]);

  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    const list = t
      ? people.filter((p) => [p.name, ...(p.aliases ?? [])].some((n) => n.toLowerCase().includes(t)))
      : people.filter((p) => kinship(p.id));
    return list.slice(0, 10);
  }, [q]);

  const go = (id: string) => {
    setOpen(false);
    navigate(hrefFor(id), { preventScrollReset: true });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`${pill} flex items-center gap-2 px-3.5 py-2 text-[13px] text-[#4A453E] hover:bg-white`}
      >
        <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
          <circle cx="7" cy="7" r="5" stroke="currentColor" strokeWidth="1.5" fill="none" />
          <path d="M11 11l3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        Search
        <span className="hidden text-[11px] text-[#9A9387] sm:inline">⌘K</span>
      </button>
      {open && (
        <div className="pointer-events-auto fixed inset-0 z-[60] flex items-start justify-center bg-black/20 px-4 pt-[12vh]" onClick={() => setOpen(false)}>
          <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-[#FBFAF7] shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <input
              ref={input}
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setI(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") setI((x) => Math.min(results.length - 1, x + 1));
                if (e.key === "ArrowUp") setI((x) => Math.max(0, x - 1));
                if (e.key === "Enter" && results[i]) go(results[i].id);
              }}
              placeholder="Search people"
              className="w-full border-b border-black/5 bg-transparent px-5 py-4 text-[16px] outline-none placeholder:text-[#9A9387]"
            />
            <ul className="max-h-[50vh] overflow-y-auto p-2">
              {results.map((p, k) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setI(k)}
                    onClick={() => go(p.id)}
                    className={`flex w-full items-baseline justify-between gap-3 rounded-xl px-3 py-2 text-left ${k === i ? "bg-black/[0.05]" : ""}`}
                  >
                    <span className="font-['Instrument_Serif'] text-[19px] leading-tight">{p.name}</span>
                    <span className="shrink-0 text-[12px] text-[#7A7367]">{[kinship(p.id), yearsLabel(p)].filter(Boolean).join(" · ")}</span>
                  </button>
                </li>
              ))}
              {!results.length && <li className="px-3 py-3 text-[14px] text-[#7A7367]">No one by that name yet.</li>}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}

const CSS = `
.artifact-md p { margin: 0.6em 0; }
.artifact-md table { width: 100%; border-collapse: collapse; margin: 0.8em 0; font-size: 12px; }
.artifact-md th, .artifact-md td { border-bottom: 1px solid rgba(60,45,30,0.15); padding: 5px 6px; text-align: left; vertical-align: top; }
.artifact-md th { font-weight: 600; color: #5E5446; }
.artifact-md ul, .artifact-md ol { padding-left: 1.2em; margin: 0.5em 0; list-style: disc; }
.artifact-md ol { list-style: decimal; }
.artifact-md hr { border: 0; border-top: 1px dashed rgba(60,45,30,0.25); margin: 1.4em 0; }
.artifact-md strong { font-weight: 600; }
.artifact-md code { font-family: ui-monospace, monospace; font-size: 0.95em; background: rgba(60,45,30,0.07); padding: 0 3px; border-radius: 3px; }
`;
