import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { collectResolvedArtifacts, getBranchPalette, relationshipToRoot } from "./helpers";
import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  ExternalLink,
  Maximize2,
  Minus,
  Plus,
  X,
} from "./icons";
import type { ArtifactHotspot, FamilyDataset, ResolvedArtifact } from "./types";

interface ArtifactsViewProps {
  data: FamilyDataset;
  subMode: "gallery" | "index";
  activeArtifactFile: string | null;
  onOpenArtifactFile: (file: string | null) => void;
  onSelectPerson: (personId: string) => void;
}

export function ArtifactsView({
  data,
  subMode,
  activeArtifactFile,
  onOpenArtifactFile,
  onSelectPerson,
}: ArtifactsViewProps) {
  const artifacts = useMemo(() => collectResolvedArtifacts(data), [data]);
  const [indexQuery, setIndexQuery] = useState("");
  const [tableZoom, setTableZoom] = useState(1);

  const activeIdx = useMemo(
    () => (activeArtifactFile ? artifacts.findIndex((a) => a.file === activeArtifactFile) : -1),
    [artifacts, activeArtifactFile]
  );
  const activeArtifact: ResolvedArtifact | null = activeIdx >= 0 ? artifacts[activeIdx] : null;

  const sortedSources = useMemo(() => {
    const q = indexQuery.trim().toLowerCase();
    return Object.values(data.sources)
      .filter((s) => {
        if (!q) return true;
        return `${s.title} ${s.repository || ""} ${s.citation} ${s.type}`.toLowerCase().includes(q);
      })
      .sort((a, b) => a.id.localeCompare(b.id));
  }, [data.sources, indexQuery]);

  return (
    <div className="relative h-full w-full overflow-y-auto bg-[#FAF9F5] px-5 pb-28 pt-20 sm:px-10">
      {subMode === "gallery" ? (
        <div
          className="mx-auto max-w-7xl transition-transform duration-200 origin-top"
          style={{ transform: `scale(${tableZoom})` }}
        >
          {/* Museum Contact-Sheet Tabletop (matches Tyler Beauchamp's Artifacts Gallery!) */}
          <div className="grid grid-cols-1 gap-x-9 gap-y-12 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {artifacts.map((art, i) => {
              const isDoc =
                art.type === "Parish Register" ||
                art.type === "Death Certificate" ||
                art.type === "Federal Census" ||
                art.type === "Newspaper Obituary";
              return (
                <button
                  key={art.id}
                  onClick={() => onOpenArtifactFile(art.file)}
                  className="group flex flex-col items-center justify-end text-left focus:outline-none"
                >
                  <div className="relative flex w-full items-center justify-center">
                    <div
                      className={`overflow-hidden transition duration-300 group-hover:-translate-y-1 group-hover:shadow-[0_18px_40px_rgba(24,22,18,0.14)] ${
                        isDoc
                          ? "rounded-[4px] border border-black/10 bg-white p-1.5 shadow-[0_6px_22px_rgba(24,22,18,0.08)]"
                          : "rounded-lg border border-black/10 bg-[#F3F0E7] p-2 shadow-[0_8px_24px_rgba(24,22,18,0.09)]"
                      }`}
                    >
                      <img
                        src={art.file}
                        alt={art.title}
                        loading={i < 12 ? "eager" : "lazy"}
                        className="max-h-56 w-auto object-contain"
                      />
                    </div>
                  </div>

                  {/* Archival Placard Slip underneath (warm aged index slip like frame_06!) */}
                  <div className="mt-3.5 w-full rounded-[4px] border border-[#E5DEC9] bg-[#F5F0E1] px-3 py-2 shadow-[0_1px_3px_rgba(24,22,18,0.04)] transition group-hover:border-[#CFC4A8]">
                    <div className="flex items-baseline justify-between gap-2 text-[11px] text-[#7A725E]">
                      <span className="truncate font-medium">{art.person.name}</span>
                      {art.year && <span className="shrink-0 font-mono text-[10px]">{art.year}</span>}
                    </div>
                    <div
                      style={{ fontFamily: "Georgia, 'Instrument Serif', serif" }}
                      className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-[#2B2822]"
                    >
                      {art.narrative}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        /* Archival Source Index View */
        <div className="mx-auto max-w-5xl">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-black/[0.08] pb-4">
            <div>
              <h2
                style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
                className="text-4xl text-[#1D1C1A]"
              >
                Archival Index
              </h2>
              <p className="mt-1 text-xs text-[#6B675E]">
                {sortedSources.length} primary civil, parish, passenger, census, military, and cemetery records
              </p>
            </div>
            <input
              value={indexQuery}
              onChange={(e) => setIndexQuery(e.target.value)}
              placeholder="Filter records, towns, repositories..."
              className="w-full max-w-xs rounded-full border border-black/10 bg-white px-4 py-2 text-xs text-[#1D1C1A] placeholder:text-[#8A847A] focus:border-[#1D1C1A] focus:outline-none"
            />
          </div>

          <div className="divide-y divide-black/[0.06] rounded-3xl border border-black/[0.07] bg-white/85">
            {sortedSources.map((src) => {
              const linkedArt = artifacts.find((a) => a.source?.id === src.id);
              return (
                <div key={src.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] text-[#8A847A]">{src.id}</span>
                      <span className="rounded-full bg-[#EFECE4] px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#5C584F]">
                        {src.type.replace(/_/g, " ")}
                      </span>
                      {src.repository && <span className="text-xs text-[#7A756C]">{src.repository}</span>}
                    </div>
                    <div className="mt-1 text-sm font-semibold text-[#1D1C1A]">{src.title}</div>
                    <div className="mt-0.5 text-xs leading-relaxed text-[#5C584F]">{src.citation}</div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {linkedArt && (
                      <button
                        onClick={() => onOpenArtifactFile(linkedArt.file)}
                        className="flex items-center gap-2 rounded-full border border-black/10 bg-[#FAF9F5] px-3 py-1.5 text-xs font-medium text-[#1D1C1A] hover:bg-[#EFECE4]"
                      >
                        <img src={linkedArt.file} alt="" className="h-5 w-5 rounded object-cover" />
                        Inspect scan
                      </button>
                    )}
                    {src.url && (
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-black/10 text-[#5C584F] hover:bg-[#EFECE4] hover:text-[#1D1C1A]"
                        title="External repository link"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Bottom-right Zoom Pill for Gallery */}
      {subMode === "gallery" && (
        <div className="fixed bottom-5 right-5 z-20 hidden items-center gap-1 rounded-full border border-black/[0.08] bg-white/90 px-2 py-1.5 text-xs font-medium text-[#1D1C1A] shadow-[0_8px_28px_rgba(24,22,18,0.08)] backdrop-blur-md sm:flex">
          <button
            onClick={() => setTableZoom((z) => Math.max(0.75, +(z - 0.15).toFixed(2)))}
            className="rounded-full p-1.5 text-[#5C584F] hover:bg-black/[0.05] hover:text-[#1D1C1A]"
            aria-label="Zoom out gallery"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="w-12 text-center tabular-nums">{Math.round(tableZoom * 100)}%</span>
          <button
            onClick={() => setTableZoom((z) => Math.min(1.45, +(z + 0.15).toFixed(2)))}
            className="rounded-full p-1.5 text-[#5C584F] hover:bg-black/[0.05] hover:text-[#1D1C1A]"
            aria-label="Zoom in gallery"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => setTableZoom(1)}
            className="rounded-full p-1.5 text-[#5C584F] hover:bg-black/[0.05] hover:text-[#1D1C1A]"
            aria-label="Reset gallery zoom"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Darkroom Deep-Zoom Lightbox Modal */}
      {activeArtifact && (
        <ArtifactLightboxModal
          artifacts={artifacts}
          activeIdx={activeIdx}
          onSelectIdx={(idx) => onOpenArtifactFile(artifacts[idx].file)}
          onClose={() => onOpenArtifactFile(null)}
          onJumpToPerson={(pid) => {
            onOpenArtifactFile(null);
            onSelectPerson(pid);
          }}
        />
      )}
    </div>
  );
}

interface ArtifactLightboxModalProps {
  artifacts: ResolvedArtifact[];
  activeIdx: number;
  onSelectIdx: (idx: number) => void;
  onClose: () => void;
  onJumpToPerson: (pid: string) => void;
}

export function ArtifactLightboxModal({
  artifacts,
  activeIdx,
  onSelectIdx,
  onClose,
  onJumpToPerson,
}: ArtifactLightboxModalProps) {
  const art = artifacts[activeIdx];
  const stageRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const [animating, setAnimating] = useState(false);
  const [activeHotspot, setActiveHotspot] = useState<number | null>(null);
  const [parsedMode, setParsedMode] = useState<boolean>(false);

  const dragRef = useRef<{ dragging: boolean; sx: number; sy: number; ox: number; oy: number }>({
    dragging: false,
    sx: 0,
    sy: 0,
    ox: 0,
    oy: 0,
  });

  // Reset zoom when switching artifact
  useEffect(() => {
    setView({ x: 0, y: 0, k: 1 });
    setActiveHotspot(null);
    setParsedMode(false);
  }, [art.id]);

  // Keyboard navigation (<, >, Esc)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") onSelectIdx((activeIdx - 1 + artifacts.length) % artifacts.length);
      if (e.key === "ArrowRight") onSelectIdx((activeIdx + 1) % artifacts.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeIdx, artifacts.length, onClose, onSelectIdx]);

  // Wheel zoom inside darkroom stage
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = Math.exp(-e.deltaY * 0.0025);
      setView((prev) => {
        const nextK = Math.max(0.6, Math.min(7.0, prev.k * factor));
        return {
          k: nextK,
          x: prev.x * (nextK / prev.k),
          y: prev.y * (nextK / prev.k),
        };
      });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const focusHotspot = useCallback((h: ArtifactHotspot, idx: number) => {
    const img = imgRef.current;
    if (!img) return;
    const rect = img.getBoundingClientRect();
    // Base unscaled rendered width/height of the image
    const baseW = rect.width / view.k;
    const baseH = rect.height / view.k;
    // Offset from image center (50%, 50%)
    const dxNorm = (50 - h.x) / 100;
    const dyNorm = (50 - h.y) / 100;
    const targetK = h.zoom;
    setActiveHotspot(idx);
    setAnimating(true);
    window.setTimeout(() => setAnimating(false), 460);
    setView({
      k: targetK,
      x: dxNorm * baseW * targetK,
      y: dyNorm * baseH * targetK,
    });
  }, [view.k]);

  const pal = getBranchPalette(art.person);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#141413] text-[#F5F3EC] lg:flex-row">
      {/* Left/Center Darkroom Image Stage */}
      <div className="relative flex flex-1 flex-col overflow-hidden">
        {/* Top bar */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between px-6 py-5">
          <div className="pointer-events-auto font-mono text-xs tracking-wider text-[#9E9A90]">
            {String(activeIdx + 1).padStart(2, "0")} / {String(artifacts.length).padStart(2, "0")}
          </div>
          <div className="pointer-events-auto flex items-center gap-2">
            {art.source?.url && (
              <a
                href={art.source.url}
                target="_blank"
                rel="noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-[#E5E2D9] transition hover:bg-white/20"
                title="Open source record"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
            <button
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-[#E5E2D9] transition hover:bg-white/20"
              aria-label="Close viewer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Interactive Pan/Zoom Stage */}
        <div
          ref={stageRef}
          className="relative flex flex-1 cursor-grab items-center justify-center overflow-hidden p-8 active:cursor-grabbing sm:p-14"
          onPointerDown={(e) => {
            dragRef.current = { dragging: true, sx: e.clientX, sy: e.clientY, ox: view.x, oy: view.y };
          }}
          onPointerMove={(e) => {
            if (!dragRef.current.dragging) return;
            setView((prev) => ({
              ...prev,
              x: dragRef.current.ox + (e.clientX - dragRef.current.sx),
              y: dragRef.current.oy + (e.clientY - dragRef.current.sy),
            }));
          }}
          onPointerUp={() => {
            dragRef.current.dragging = false;
          }}
          onPointerLeave={() => {
            dragRef.current.dragging = false;
          }}
        >
          <img
            ref={imgRef}
            src={art.file}
            alt={art.title}
            draggable={false}
            style={{
              transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`,
              transition: animating ? "transform 440ms cubic-bezier(0.22, 1, 0.36, 1)" : "none",
            }}
            className="max-h-[72vh] max-w-[86%] select-none rounded shadow-[0_24px_80px_rgba(0,0,0,0.65)]"
          />

          {/* Prev / Next Arrows */}
          <button
            onClick={() => onSelectIdx((activeIdx - 1 + artifacts.length) % artifacts.length)}
            className="absolute left-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-[#E5E2D9] backdrop-blur transition hover:bg-white/20"
            aria-label="Previous artifact"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            onClick={() => onSelectIdx((activeIdx + 1) % artifacts.length)}
            className="absolute right-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-[#E5E2D9] backdrop-blur transition hover:bg-white/20"
            aria-label="Next artifact"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        {/* Bottom Caption + Zoom Pill */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 pb-5 pt-2">
          <div className="min-w-0 flex-1 text-center lg:pl-20">
            <div
              style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
              className="truncate text-2xl italic text-[#F5F3EC]"
            >
              {art.title}
            </div>
            <div className="mt-0.5 truncate text-xs text-[#9E9A90]">
              {[art.dateLabel, art.subtitle].filter(Boolean).join(" — ")}
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-full bg-white/[0.08] px-2 py-1 text-xs text-[#E5E2D9]">
            <button
              onClick={() => setView((v) => ({ ...v, k: Math.max(0.6, +(v.k / 1.3).toFixed(2)) }))}
              className="rounded-full p-1.5 hover:bg-white/10"
              aria-label="Zoom out"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => {
                setActiveHotspot(null);
                setAnimating(true);
                window.setTimeout(() => setAnimating(false), 300);
                setView({ x: 0, y: 0, k: 1 });
              }}
              className="w-14 text-center tabular-nums hover:underline"
            >
              {Math.round(view.k * 100)}%
            </button>
            <button
              onClick={() => setView((v) => ({ ...v, k: Math.min(7, +(v.k * 1.3).toFixed(2)) }))}
              className="rounded-full p-1.5 hover:bg-white/10"
              aria-label="Zoom in"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Right Inspector Panel (matches Tyler Beauchamp's Darkroom Callout & Parsed Text Panel!) */}
      <aside className="flex max-h-[44vh] w-full flex-col overflow-y-auto border-t border-white/10 bg-[#1C1C1A] p-6 lg:m-4 lg:max-h-none lg:w-[390px] lg:rounded-3xl lg:border">
        {parsedMode ? (
          <div className="space-y-4">
            <button
              onClick={() => setParsedMode(false)}
              className="inline-flex items-center gap-1.5 text-xs text-[#A8A399] hover:text-white"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Back to artifact
            </button>
            <h3 style={{ fontFamily: "'Instrument Serif', Georgia, serif" }} className="text-3xl text-white">
              Parsed text
            </h3>
            {art.transcription ? (
              <div className="space-y-3 text-sm leading-relaxed text-[#DDD9CE]">
                <p className="whitespace-pre-line">{art.transcription}</p>
                {art.translation && (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
                    <div className="mb-1 text-[11px] uppercase tracking-wider text-[#9E9A90]">English translation</div>
                    <p className="whitespace-pre-line text-xs leading-relaxed text-[#EDEAE2]">{art.translation}</p>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm leading-relaxed text-[#B8B3A8]">{art.source?.citation || art.narrative}</p>
            )}
          </div>
        ) : (
          <div className="flex flex-1 flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="text-xs text-[#9E9A90]">{art.dateLabel}</div>
              <h3
                style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
                className="text-[32px] leading-[1.1] text-white"
              >
                {art.title}
              </h3>
              <p className="text-[13.5px] leading-relaxed text-[#CFCBC0]">{art.narrative}</p>

              {/* Linked Ancestor Chip */}
              <button
                onClick={() => onJumpToPerson(art.person.id)}
                className="flex w-full items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-left transition hover:bg-white/[0.08]"
              >
                <div className="flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: pal.fill }} />
                  <div>
                    <div className="text-xs font-medium text-white">{art.person.name}</div>
                    <div className="text-[11px] text-[#9E9A90]">{relationshipToRoot(art.person)}</div>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-[#9E9A90]" />
              </button>

              {/* Interactive Hotspot Zoom Buttons */}
              {art.hotspots.length > 0 && (
                <div className="space-y-2 pt-1">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-[#8F8B82]">
                    Document callouts
                  </div>
                  {art.hotspots.map((h, idx) => (
                    <button
                      key={idx}
                      onClick={() => focusHotspot(h, idx)}
                      className={`flex w-full items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${
                        activeHotspot === idx
                          ? "border-white/30 bg-white/[0.14] text-white"
                          : "border-white/[0.07] bg-white/[0.05] text-[#DDD9CE] hover:bg-white/[0.1]"
                      }`}
                    >
                      <Crosshair className="h-3.5 w-3.5 shrink-0 text-[#B8B3A8]" />
                      <span>{h.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Bottom Parsed Text Preview */}
            {(art.transcription || art.source?.citation) && (
              <div className="border-t border-white/10 pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#9E9A90]">Parsed text</span>
                  <button
                    onClick={() => setParsedMode(true)}
                    className="text-xs text-[#E5E2D9] underline-offset-4 hover:underline"
                  >
                    Read full text
                  </button>
                </div>
                <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[#B8B3A8]">
                  {art.transcription || art.source?.citation}
                </p>
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
