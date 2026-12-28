import { useEffect, useMemo, useState } from "react";
import type { MetaFunction } from "react-router";
import { FanChart } from "~/components/agy-tree/FanChart";
import { BookOpen, Compass, GitFork, HelpCircle, ImageIcon, Search, ShieldCheck } from "~/components/agy-tree/icons";
import { MigrationMap } from "~/components/agy-tree/MigrationMap";
import { MysteriesView } from "~/components/agy-tree/MysteriesView";
import { PedigreeGraph } from "~/components/agy-tree/PedigreeGraph";
import { PersonDrawer } from "~/components/agy-tree/PersonDrawer";
import { StoriesView } from "~/components/agy-tree/StoriesView";
import type { FamilyDataset, Person } from "~/components/agy-tree/types";

export const meta: MetaFunction = () => [
  { title: "Bolnick & Pfriender Family Tree" },
  { name: "robots", content: "noindex, nofollow" },
];

type Tab = "fan" | "pedigree" | "map" | "stories" | "gallery" | "mysteries";

export default function AgyTreeRoute() {
  const [data, setData] = useState<FamilyDataset | null>(null);
  const [tab, setTab] = useState<Tab>("fan");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [emptyHint, setEmptyHint] = useState<string | null>(null);

  useEffect(() => {
    fetch("/agy-tree/data/family-data.json")
      .then((r) => r.json())
      .then((d: FamilyDataset) => setData(d));
  }, []);

  const searchHits = useMemo(() => {
    if (!data || !query.trim()) return [];
    const q = query.toLowerCase();
    return Object.values(data.people)
      .filter((p) =>
        [p.name, ...(p.variants || []), p.birth?.place, p.death?.place, p.occupation, p.id]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 8);
  }, [data, query]);

  const allMedia = useMemo(() => {
    if (!data) return [];
    const items: Array<{ person: Person; file: string; caption: string; type: string }> = [];
    const seen = new Set<string>();
    for (const p of Object.values(data.people).sort((a, b) => (a.ahnentafel ?? 9999) - (b.ahnentafel ?? 9999))) {
      for (const m of p.media || []) {
        if (seen.has(m.file)) continue;
        seen.add(m.file);
        items.push({ person: p, file: m.file, caption: m.caption, type: m.type });
      }
    }
    return items;
  }, [data]);

  const branchCounts = useMemo(() => {
    if (!data) return [];
    return Object.entries(data.branches).map(([key, meta]) => {
      const members = Object.values(data.people).filter((p) => p.branch === key);
      const years = members
        .flatMap((p) => [p.birth?.date, p.death?.date])
        .map((s) => s?.match(/\b(1\d{3}|20\d{2})\b/)?.[1])
        .filter(Boolean)
        .map(Number);
      const earliest = years.length ? Math.min(...years) : null;
      return { key, meta, count: members.length, earliest };
    });
  }, [data]);

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0c0e13] text-sm text-slate-400">
        Loading Bolnick &amp; Pfriender Family Tree...
      </div>
    );
  }

  const provenLinks = data.links.filter((l) => l.confidence === "proven").length;
  const maxGen = Math.max(...Object.values(data.people).map((p) => p.generation || 1));

  return (
    <div className="min-h-screen bg-[#0c0e13] text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-[#0c0e13]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-3.5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-white">{data.title}</h1>
              <span className="inline-flex items-center rounded-full border border-amber-400/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-200">
                Work in progress
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                <ShieldCheck className="h-3 w-3" /> Living details private
              </span>
            </div>
            <div className="mt-0.5 flex flex-wrap gap-3 text-xs text-slate-400">
              <span><b className="text-slate-200">{data.stats.total_people}</b> ancestors</span>
              <span><b className="text-slate-200">{maxGen}</b> generations</span>
              <span><b className="text-emerald-300">{provenLinks}</b>/{data.links.length} proven links</span>
              <span><b className="text-slate-200">{data.stats.total_sources}</b> primary sources</span>
              <span><b className="text-sky-300">{allMedia.length}</b> photos &amp; scans</span>
            </div>
          </div>

          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ancestor, town, trade..."
              className="w-full rounded-xl border border-slate-800 bg-slate-900/90 py-2 pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
            {searchHits.length > 0 && (
              <div className="absolute left-0 right-0 top-10 z-50 rounded-xl border border-slate-700 bg-slate-900 p-1.5 shadow-2xl">
                {searchHits.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      setSelectedId(p.id);
                      setQuery("");
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs hover:bg-slate-800"
                  >
                    <span className="font-medium text-white">{p.name}</span>
                    <span className="font-mono text-[10px] text-slate-400">{p.id} (G{p.generation})</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-5 pb-2.5 text-xs font-medium">
          {(
            [
              ["fan", "Fan Chart", Compass],
              ["pedigree", "Generations", GitFork],
              ["map", "Migration Map", Compass],
              ["stories", `Stories (${data.stories.length})`, BookOpen],
              ["gallery", `Photos & Docs (${allMedia.length})`, ImageIcon],
              ["mysteries", `Open Questions (${data.mysteries.filter((m) => m.status === "open").length})`, HelpCircle],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                tab === id
                  ? "bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/40"
                  : "text-slate-400 hover:bg-slate-800/70 hover:text-slate-200"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-6">
        <div className="mb-5 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {branchCounts.map(({ key, meta, count, earliest }) => (
            <div
              key={key}
              className="rounded-xl border border-slate-800/90 bg-slate-900/60 px-3.5 py-2.5"
              style={{ borderTopWidth: "2px", borderTopColor: meta.color }}
            >
              <div className="text-xs font-semibold text-white">{meta.label.split("(")[0].trim()}</div>
              <div className="mt-0.5 text-[11px] text-slate-400">
                <b className="text-slate-200">{count}</b> ancestors{earliest ? `, back to ${earliest}` : ""}
              </div>
            </div>
          ))}
        </div>

        {emptyHint && (
          <div className="mb-4 flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-950/20 px-4 py-3 text-xs text-amber-200">
            <span>{emptyHint}</span>
            <button onClick={() => setEmptyHint(null)} className="ml-4 text-slate-400 hover:text-white">
              Dismiss
            </button>
          </div>
        )}

        {tab === "fan" && (
          <FanChart
            data={data}
            selectedId={selectedId}
            onSelectPerson={(id) => {
              setEmptyHint(null);
              setSelectedId(id);
            }}
            onSelectEmptySlot={(ahn, child, role) => {
              setEmptyHint(
                `Slot A-${ahn}: ${role} of ${child.name} (${child.id}). Click ${child.name} to inspect cited records.`
              );
            }}
          />
        )}

        {tab === "pedigree" && (
          <PedigreeGraph data={data} selectedId={selectedId} onSelectPerson={setSelectedId} />
        )}

        {tab === "map" && <MigrationMap data={data} onSelectPerson={setSelectedId} />}

        {tab === "stories" && <StoriesView data={data} onSelectPerson={setSelectedId} />}

        {tab === "gallery" && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {allMedia.map((m, i) => (
              <button
                key={i}
                onClick={() => setSelectedId(m.person.id)}
                className="group overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70 text-left hover:border-amber-400/60"
              >
                <img src={m.file} alt={m.caption} className="h-52 w-full object-cover transition group-hover:scale-105" />
                <div className="p-3.5">
                  <div className="text-xs font-semibold text-white">{m.caption}</div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                    <span>{m.person.name} ({m.person.id})</span>
                    <span className="uppercase text-amber-300">{m.type}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {tab === "mysteries" && <MysteriesView data={data} onSelectPerson={setSelectedId} />}
      </main>

      {selectedId && data.people[selectedId] && (
        <PersonDrawer
          data={data}
          person={data.people[selectedId]}
          onClose={() => setSelectedId(null)}
          onSelectPerson={setSelectedId}
        />
      )}
    </div>
  );
}
