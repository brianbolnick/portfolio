import { useCallback, useEffect, useMemo, useState } from "react";
import type { MetaFunction } from "react-router";
import { ArtifactsView, ArtifactLightboxModal } from "~/components/family-tree/ArtifactsView";
import { CommandSearchModal } from "~/components/family-tree/CommandSearchModal";
import { FanChart, type FanFocusRequest } from "~/components/family-tree/FanChart";
import { BRANCH_PALETTES, collectResolvedArtifacts } from "~/components/family-tree/helpers";
import {
  ChevronDown,
  FanIcon,
  Layers,
  Maximize2,
  Minus,
  Plus,
  Search,
} from "~/components/family-tree/icons";
import { MigrationMap } from "~/components/family-tree/MigrationMap";
import { PedigreeGraph } from "~/components/family-tree/PedigreeGraph";
import { PersonDrawer } from "~/components/family-tree/PersonDrawer";
import { StoryView } from "~/components/family-tree/StoryView";
import { SummaryBookView } from "~/components/family-tree/SummaryBookView";
import { TimelineView } from "~/components/family-tree/TimelineView";
import { TreeChart } from "~/components/family-tree/TreeChart";
import type { FamilyDataset } from "~/components/family-tree/types";

export const meta: MetaFunction = () => [
  { title: "Bolnick family tree (consolidated)" },
  { name: "robots", content: "noindex, nofollow" },
];

type Mode = "story" | "tree" | "artifacts" | "timeline" | "places" | "summary";

export default function FamilyTreeRoute() {
  const [data, setData] = useState<FamilyDataset | null>(null);
  const [mode, setMode] = useState<Mode>("tree");

  // Sub-modes matching Tyler Beauchamp's top-center / bottom-right contextual pills
  const [treeDisplay, setTreeDisplay] = useState<"fan" | "chart" | "generations">("fan");
  const [artifactsSubMode, setArtifactsSubMode] = useState<"gallery" | "index">("gallery");
  const [timelineSubMode, setTimelineSubMode] = useState<"stories" | "events">("events");

  // Tree controls & menus
  const [maxGenLimit, setMaxGenLimit] = useState<number>(13);
  const [branchFilter, setBranchFilter] = useState<string | null>(null);
  const [zoomPct, setZoomPct] = useState<number>(48);
  const [fitNonce, setFitNonce] = useState<number>(0);
  const [zoomStepNonce, setZoomStepNonce] = useState<{ delta: number; nonce: number } | null>(null);
  const [focusRequest, setFocusRequest] = useState<FanFocusRequest | null>(null);

  // Popovers & modals
  const [titleMenuOpen, setTitleMenuOpen] = useState(false);
  const [genMenuOpen, setGenMenuOpen] = useState(false);
  const [chartMenuOpen, setChartMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [lightboxFile, setLightboxFile] = useState<string | null>(null);
  const [placeJumpTarget, setPlaceJumpTarget] = useState<string | null>(null);

  useEffect(() => {
    if (!data) return;
    const id = new URLSearchParams(window.location.search).get("person");
    if (id && data.people[id]) setSelectedId(id);
  }, [data]);

  useEffect(() => {
    fetch("/family-tree/data/family-data.json")
      .then((r) => r.json())
      .then((d: FamilyDataset) => setData(d));
  }, []);

  // Global Cmd+K / Ctrl+K shortcut for search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const artifacts = useMemo(() => (data ? collectResolvedArtifacts(data) : []), [data]);
  const globalLightboxIdx = useMemo(
    () => (lightboxFile ? artifacts.findIndex((a) => a.file === lightboxFile) : -1),
    [artifacts, lightboxFile]
  );

  const closeMenus = useCallback(() => {
    setTitleMenuOpen(false);
    setGenMenuOpen(false);
    setChartMenuOpen(false);
  }, []);

  const handleShowInTree = useCallback((personId: string) => {
    setMode("tree");
    setTreeDisplay("fan");
    setBranchFilter(null);
    setMaxGenLimit(13);
    setSelectedId(personId);
    setFocusRequest({ personId, nonce: Date.now() });
  }, []);

  if (!data) {
    return (
      <div className="flex h-[100dvh] w-full items-center justify-center bg-[#FAF9F5] text-sm text-[#7A756C]">
        <span style={{ fontFamily: "'Instrument Serif', Georgia, serif" }} className="text-2xl italic text-[#3B3833]">
          Loading family archive…
        </span>
      </div>
    );
  }

  const maxDataGen = Math.max(...Object.values(data.people).map((p) => p.generation || 1));
  const provenCount = data.links.filter((l) => l.confidence === "proven").length;

  return (
    <div
      onClick={closeMenus}
      className="relative h-[100dvh] w-full overflow-hidden bg-[#FAF9F5] font-sans text-[#1D1C1A] antialiased print:h-auto print:overflow-visible"
    >
      {/* ===================================================================== */}
      {/* FLOATING TOP-LEFT PILL: Italic Serif "Family Tree ▾" + WIP indicator */}
      {/* ===================================================================== */}
      <div className="fixed left-5 top-5 z-30 print:hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setTitleMenuOpen((v) => !v);
              setGenMenuOpen(false);
              setChartMenuOpen(false);
            }}
            className="inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-white/92 px-4 py-2 shadow-[0_8px_28px_rgba(24,22,18,0.07)] backdrop-blur-md transition hover:bg-white"
          >
            <span
              style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
              className="text-[22px] italic leading-none text-[#1D1C1A]"
            >
              Family Tree
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-[#6B675E]" />
          </button>

          <span className="hidden items-center gap-1.5 rounded-full border border-black/[0.07] bg-white/80 px-3 py-1.5 text-[11px] font-medium text-[#6B675E] backdrop-blur-md sm:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-[#B38338]" />
            Work in progress
          </span>
        </div>

        {/* Quiet Archival Popover */}
        {titleMenuOpen && (
          <div className="mt-2 w-80 rounded-3xl border border-black/10 bg-[#FAF9F5]/98 p-4 shadow-[0_24px_60px_rgba(24,22,18,0.16)] backdrop-blur-xl">
            <div
              style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
              className="text-2xl leading-tight text-[#1D1C1A]"
            >
              {data.title}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#6B675E]">
              {data.stats.total_people} ancestors across {maxDataGen} generations ({provenCount} proven links,{" "}
              {data.stats.total_sources} cited sources). Living relatives show name and relationship only.
            </p>

            <div className="mt-3.5 border-t border-black/[0.07] pt-3">
              <div className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-[#8A847A]">
                Filter branch
              </div>
              <div className="space-y-1">
                <button
                  onClick={() => {
                    setBranchFilter(null);
                    setMode("tree");
                    setTitleMenuOpen(false);
                    setFitNonce((n) => n + 1);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-left text-xs transition ${
                    branchFilter === null ? "bg-[#1D1C1A] font-medium text-white" : "text-[#3B3833] hover:bg-black/[0.05]"
                  }`}
                >
                  <span>All four branches</span>
                  <span>{data.stats.total_people}</span>
                </button>
                {Object.values(BRANCH_PALETTES).map((b) => {
                  const count = Object.values(data.people).filter((p) => p.branch === b.key).length;
                  return (
                    <button
                      key={b.key}
                      onClick={() => {
                        setBranchFilter(b.key);
                        setMode("tree");
                        setTitleMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-left text-xs transition ${
                        branchFilter === b.key
                          ? "bg-[#1D1C1A] font-medium text-white"
                          : "text-[#3B3833] hover:bg-black/[0.05]"
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: b.fill }} />
                        {b.shortLabel}
                      </span>
                      <span className="opacity-70">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* FLOATING TOP-CENTER SEGMENTED PILL (Contextual on Artifacts/Timeline) */}
      {/* ===================================================================== */}
      {mode === "artifacts" && (
        <div className="fixed left-1/2 top-5 z-20 -translate-x-1/2 print:hidden">
          <div className="inline-flex rounded-full border border-black/[0.08] bg-white/92 p-1 text-xs font-medium text-[#6B675E] shadow-[0_8px_28px_rgba(24,22,18,0.07)] backdrop-blur-md">
            {(
              [
                ["gallery", "Gallery"],
                ["index", "Index"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                onClick={() => setArtifactsSubMode(k)}
                className={`rounded-full px-4 py-1.5 transition ${
                  artifactsSubMode === k ? "bg-[#EFECE4] text-[#1D1C1A]" : "hover:text-[#1D1C1A]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {mode === "timeline" && data.stories.length > 0 && (
        <div className="fixed left-1/2 top-5 z-20 -translate-x-1/2 print:hidden">
          <div className="inline-flex rounded-full border border-black/[0.08] bg-white/92 p-1 text-xs font-medium text-[#6B675E] shadow-[0_8px_28px_rgba(24,22,18,0.07)] backdrop-blur-md">
            {(
              [
                ["stories", "Stories"],
                ["events", "All events"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                onClick={() => setTimelineSubMode(k)}
                className={`rounded-full px-4 py-1.5 transition ${
                  timelineSubMode === k ? "bg-[#EFECE4] text-[#1D1C1A]" : "hover:text-[#1D1C1A]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* FLOATING TOP-RIGHT PILL: Search ⌘K                                   */}
      {/* ===================================================================== */}
      <div
        className={`fixed top-5 z-20 transition-all print:hidden ${
          selectedId && mode !== "summary" ? "right-5 lg:right-[464px]" : "right-5"
        }`}
      >
        <button
          onClick={() => setSearchOpen(true)}
          className="inline-flex items-center gap-2.5 rounded-full border border-black/[0.08] bg-white/92 px-4 py-2 text-xs font-medium text-[#1D1C1A] shadow-[0_8px_28px_rgba(24,22,18,0.07)] backdrop-blur-md transition hover:bg-white"
        >
          <Search className="h-3.5 w-3.5 text-[#6B675E]" />
          <span>Search</span>
          <kbd className="hidden rounded bg-[#EFECE4] px-1.5 py-0.5 font-sans text-[10px] font-medium text-[#7A756C] sm:inline">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* ===================================================================== */}
      {/* MAIN SPATIAL VIEWPORT                                                 */}
      {/* ===================================================================== */}
      <main className="h-full w-full">
        {mode === "tree" &&
          (treeDisplay === "fan" ? (
            <FanChart
              data={data}
              selectedId={selectedId}
              maxGenLimit={maxGenLimit}
              branchFilter={branchFilter}
              focusRequest={focusRequest}
              zoomPct={zoomPct}
              onZoomPctChange={setZoomPct}
              fitNonce={fitNonce}
              zoomStepNonce={zoomStepNonce}
              onSelectPerson={setSelectedId}
            />
          ) : treeDisplay === "chart" ? (
            <TreeChart data={data} selectedId={selectedId} maxGenLimit={maxGenLimit} onSelectPerson={setSelectedId} />
          ) : (
            <PedigreeGraph
              data={data}
              selectedId={selectedId}
              branchFilter={branchFilter}
              maxGenLimit={maxGenLimit}
              onSelectPerson={setSelectedId}
            />
          ))}

        {mode === "artifacts" && (
          <ArtifactsView
            data={data}
            subMode={artifactsSubMode}
            activeArtifactFile={lightboxFile}
            onOpenArtifactFile={setLightboxFile}
            onSelectPerson={(pid) => {
              setSelectedId(pid);
            }}
          />
        )}

        {mode === "timeline" && (
          <TimelineView
            data={data}
            subMode={timelineSubMode}
            onSelectPerson={setSelectedId}
            onOpenArtifactFile={setLightboxFile}
          />
        )}

        {mode === "story" && (
          <StoryView data={data} onSelectPerson={setSelectedId} onOpenArtifactFile={setLightboxFile} />
        )}

        {mode === "places" && (
          <MigrationMap
            data={data}
            worldPathsUrl="/family-tree/data/world-paths.json"
            initialSelectedPlace={placeJumpTarget}
            onSelectPerson={setSelectedId}
            onOpenArtifactFile={setLightboxFile}
          />
        )}

        {mode === "summary" && (
          <SummaryBookView
            data={data}
            onSelectPerson={setSelectedId}
            onOpenArtifactFile={setLightboxFile}
          />
        )}
      </main>

      {/* ===================================================================== */}
      {/* FLOATING BOTTOM-LEFT NAVIGATION DOCK                                  */}
      {/* ===================================================================== */}
      <nav
        aria-label="Views"
        className="fixed bottom-5 left-1/2 z-20 -translate-x-1/2 print:hidden sm:left-5 sm:translate-x-0"
      >
        <div className="inline-flex items-center gap-0.5 rounded-full border border-black/[0.08] bg-white/92 p-1 text-xs font-medium text-[#6B675E] shadow-[0_10px_32px_rgba(24,22,18,0.09)] backdrop-blur-md">
          {(
            [
              ["story", "Story"],
              ["tree", "Tree"],
              ["timeline", "Timeline"],
              ["places", "Places"],
              ["summary", "Summary"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setMode(id)}
              className={`rounded-full px-3.5 py-2 transition sm:px-4 ${
                mode === id ? "bg-[#EFECE4] font-semibold text-[#1D1C1A]" : "hover:text-[#1D1C1A]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </nav>

      {/* ===================================================================== */}
      {/* FLOATING BOTTOM-RIGHT TREE CONTROLS (Generations, View, Zoom, Fit)    */}
      {/* ===================================================================== */}
      {mode === "tree" && (
        <div
          onClick={(e) => e.stopPropagation()}
          className={`fixed bottom-5 z-20 hidden items-center gap-2 transition-all print:hidden md:flex ${
            selectedId ? "right-[456px]" : "right-5"
          }`}
        >
          {/* Generation Depth Selector */}
          <div className="relative">
            <button
              onClick={() => {
                setGenMenuOpen((v) => !v);
                setChartMenuOpen(false);
              }}
              className="inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-white/92 px-3.5 py-2 text-xs font-medium text-[#1D1C1A] shadow-[0_8px_28px_rgba(24,22,18,0.08)] backdrop-blur-md hover:bg-white"
            >
              <Layers className="h-3.5 w-3.5 text-[#6B675E]" />
              <span>{maxGenLimit} generations</span>
              <ChevronDown className="h-3.5 w-3.5 text-[#6B675E]" />
            </button>
            {genMenuOpen && (
              <div className="absolute bottom-11 right-0 w-44 rounded-2xl border border-black/10 bg-[#FAF9F5] p-1.5 shadow-xl">
                {[6, 8, 10, 13].map((g) => (
                  <button
                    key={g}
                    onClick={() => {
                      setMaxGenLimit(g);
                      setGenMenuOpen(false);
                      setFitNonce((n) => n + 1);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition ${
                      maxGenLimit === g ? "bg-[#1D1C1A] font-medium text-white" : "text-[#3B3833] hover:bg-black/[0.05]"
                    }`}
                  >
                    <span>{g} generations</span>
                    {g === 13 && <span className="text-[10px] opacity-70">to 1604</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Chart Layout Selector (Fan chart vs Generations) */}
          <div className="relative">
            <button
              onClick={() => {
                setChartMenuOpen((v) => !v);
                setGenMenuOpen(false);
              }}
              className="inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-white/92 px-3.5 py-2 text-xs font-medium text-[#1D1C1A] shadow-[0_8px_28px_rgba(24,22,18,0.08)] backdrop-blur-md hover:bg-white"
            >
              <FanIcon className="h-3.5 w-3.5 text-[#6B675E]" />
              <span>{treeDisplay === "fan" ? "Fan chart" : treeDisplay === "chart" ? "Tree chart" : "By generation"}</span>
              <ChevronDown className="h-3.5 w-3.5 text-[#6B675E]" />
            </button>
            {chartMenuOpen && (
              <div className="absolute bottom-11 right-0 w-44 rounded-2xl border border-black/10 bg-[#FAF9F5] p-1.5 shadow-xl">
                {(
                  [
                    ["fan", "Fan chart"],
                    ["chart", "Tree chart"],
                    ["generations", "By generation"],
                  ] as const
                ).map(([k, label]) => (
                  <button
                    key={k}
                    onClick={() => {
                      setTreeDisplay(k);
                      setChartMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition ${
                      treeDisplay === k ? "bg-[#1D1C1A] font-medium text-white" : "text-[#3B3833] hover:bg-black/[0.05]"
                    }`}
                  >
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Zoom Step Pill */}
          {treeDisplay === "fan" && (
            <>
              <div className="flex items-center gap-1 rounded-full border border-black/[0.08] bg-white/92 px-2 py-1 text-xs font-medium text-[#1D1C1A] shadow-[0_8px_28px_rgba(24,22,18,0.08)] backdrop-blur-md">
                <button
                  onClick={() => setZoomStepNonce({ delta: -1, nonce: Date.now() })}
                  className="rounded-full p-1.5 text-[#5C584F] hover:bg-black/[0.05] hover:text-[#1D1C1A]"
                  aria-label="Zoom out"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-12 text-center tabular-nums">{zoomPct}%</span>
                <button
                  onClick={() => setZoomStepNonce({ delta: 1, nonce: Date.now() })}
                  className="rounded-full p-1.5 text-[#5C584F] hover:bg-black/[0.05] hover:text-[#1D1C1A]"
                  aria-label="Zoom in"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                onClick={() => setFitNonce((n) => n + 1)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-black/[0.08] bg-white/92 text-[#5C584F] shadow-[0_8px_28px_rgba(24,22,18,0.08)] backdrop-blur-md hover:bg-white hover:text-[#1D1C1A]"
                title="Fit full tree"
                aria-label="Fit full tree"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* FLOATING RIGHT PERSON DOSSIER CARD                                    */}
      {/* ===================================================================== */}
      {selectedId && data.people[selectedId] && (
        <PersonDrawer
          data={data}
          person={data.people[selectedId]}
          onClose={() => setSelectedId(null)}
          onSelectPerson={setSelectedId}
          onShowInTree={handleShowInTree}
          onOpenArtifactFile={(file) => setLightboxFile(file)}
        />
      )}

      {/* ===================================================================== */}
      {/* GLOBAL DARKROOM LIGHTBOX WHEN OPENED FROM DRAWER / TIMELINE / SUMMARY */}
      {/* ===================================================================== */}
      {mode !== "artifacts" && globalLightboxIdx >= 0 && (
        <ArtifactLightboxModal
          artifacts={artifacts}
          activeIdx={globalLightboxIdx}
          onSelectIdx={(idx) => setLightboxFile(artifacts[idx].file)}
          onClose={() => setLightboxFile(null)}
          onJumpToPerson={(pid) => {
            setLightboxFile(null);
            setSelectedId(pid);
          }}
        />
      )}

      {/* ===================================================================== */}
      {/* COMMAND-K SEARCH MODAL                                                */}
      {/* ===================================================================== */}
      {searchOpen && (
        <CommandSearchModal
          data={data}
          onClose={() => setSearchOpen(false)}
          onSelectPerson={(pid) => {
            setSelectedId(pid);
            if (mode !== "tree" && mode !== "places") {
              handleShowInTree(pid);
            } else if (mode === "tree") {
              handleShowInTree(pid);
            }
          }}
          onSelectPlace={(town) => {
            setMode("places");
            setSelectedId(null);
            setPlaceJumpTarget(town);
          }}
          onOpenArtifactFile={(file) => {
            setLightboxFile(file);
          }}
        />
      )}
    </div>
  );
}
