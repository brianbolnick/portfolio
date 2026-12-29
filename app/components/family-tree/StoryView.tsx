import { useEffect, useMemo, useRef, useState } from "react";
import { extractYear, getBranchPalette, initialsOf } from "./helpers";
import { milesBetween, normalizeTown, projectMiller } from "./MigrationMap";
import { RecordThumb, RecordViewer } from "./RecordViewer";
import type { FamilyDataset, FactEvent, MediaItem, Person, RecordImage, Story, WorldPathsData } from "./types";

interface StoryViewProps {
  data: FamilyDataset;
  worldPathsUrl?: string;
  onSelectPerson: (id: string) => void;
  onOpenArtifactFile: (file: string) => void;
}

interface ScenePoint {
  key: string;
  town: string;
  x: number;
  y: number;
  color: string;
  label: string;
  year: number | null;
}

interface SceneLine {
  key: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
}

const MAP_W = 2000;

function zoomToK(zoom: number) {
  return Math.min(28, 0.9 * Math.pow(1.6, zoom - 2));
}

function eventsOf(p: Person): Array<FactEvent & { label: string }> {
  const out: Array<FactEvent & { label: string }> = [];
  if (p.birth) out.push({ ...p.birth, label: "Born" });
  for (const r of p.residences || []) {
    out.push({
      ...r,
      label:
        r.kind === "marriage"
          ? "Married"
          : r.kind === "immigration" || /arrived|ellis/i.test(r.place || "")
            ? "Arrived"
            : r.kind === "naturalization"
              ? "Naturalized"
              : "Lived",
    });
  }
  if (p.death) out.push({ ...p.death, label: "Died" });
  return out;
}

export function StoryView({
  data,
  worldPathsUrl = "/family-tree/data/world-paths.json",
  onSelectPerson,
  onOpenArtifactFile,
}: StoryViewProps) {
  const scenes = data.journey || [];
  const [world, setWorld] = useState<WorldPathsData | null>(null);
  const [active, setActive] = useState(0);
  const [openRecord, setOpenRecord] = useState<{ image: RecordImage; title: string } | null>(null);
  const [size, setSize] = useState({ w: 800, h: 800 });
  const mapRef = useRef<HTMLDivElement | null>(null);
  const sceneRefs = useRef<Array<HTMLElement | null>>([]);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    fetch(worldPathsUrl)
      .then((r) => r.json())
      .then((w: WorldPathsData) => setWorld(w))
      .catch(() => {});
  }, [worldPathsUrl]);

  useEffect(() => {
    const el = mapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      setSize({ w: r.width, h: r.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // The chapter nearest the upper third of the reading column is the active one.
  useEffect(() => {
    const root = scrollRef.current;
    if (!root) return;
    const onScroll = () => {
      const mark = root.getBoundingClientRect().top + root.clientHeight * 0.35;
      let best = 0;
      sceneRefs.current.forEach((el, i) => {
        if (el && el.getBoundingClientRect().top <= mark) best = i;
      });
      setActive(best);
    };
    onScroll();
    root.addEventListener("scroll", onScroll, { passive: true });
    return () => root.removeEventListener("scroll", onScroll);
  }, [scenes.length]);

  const lastSceneOf = useMemo(() => {
    const m = new Map<string, string>();
    for (const sc of scenes) for (const id of sc.person_ids) m.set(id, sc.id);
    return m;
  }, [scenes]);

  const storyById = useMemo(() => new Map<string, Story>((data.stories || []).map((st) => [st.id, st])), [data.stories]);
  const [openStory, setOpenStory] = useState<string | null>(null);

  const sceneData = useMemo(
    () =>
      scenes.map((sc) => {
        const [y0, y1] = sc.years;
        const people = sc.person_ids.map((id) => data.people[id]).filter((p): p is Person => Boolean(p) && !p.living);
        const points = new Map<string, ScenePoint>();
        const lines: SceneLine[] = [];
        const records: Array<{ image: RecordImage; title: string }> = [];
        const photos: MediaItem[] = [];
        const seenSrc = new Set<string>();
        for (const p of people) {
          const color = getBranchPalette(p).accent;
          const evs = eventsOf(p)
            .filter((e) => e.place && e.lat != null && e.lng != null)
            .map((e) => ({ ...e, year: extractYear(e.date) }))
            .filter((e) => e.year == null || (e.year >= y0 - 3 && e.year <= y1 + 3))
            .sort((a, b) => (a.year ?? 0) - (b.year ?? 0));
          let prev: { x: number; y: number; lat: number; lng: number } | null = null;
          for (const e of evs) {
            const { town } = normalizeTown(e.place || "");
            const pt = projectMiller(e.lng as number, e.lat as number);
            if (!points.has(town)) {
              points.set(town, { key: town, town, x: pt.x, y: pt.y, color, label: e.label, year: e.year });
            }
            if (prev && milesBetween(prev.lat, prev.lng, e.lat as number, e.lng as number) >= 100) {
              lines.push({ key: `${p.id}-${lines.length}`, x1: prev.x, y1: prev.y, x2: pt.x, y2: pt.y, color });
            }
            prev = { ...pt, lat: e.lat as number, lng: e.lng as number };
            for (const sid of e.sources || []) {
              if (seenSrc.has(sid)) continue;
              seenSrc.add(sid);
              const src = data.sources[sid];
              const img = src?.images?.[0];
              if (img) records.push({ image: img, title: `${p.name}: ${src.title}` });
            }
          }
          for (const m of p.media || []) {
            if (m.type === "record" || photos.some((x) => x.file === m.file)) continue;
            const ym = `${m.caption || ""} ${m.title || ""}`.match(/\b(1[6-9]\d\d|20[0-2]\d)\b/);
            const yr = ym ? Number(ym[1]) : null;
            const fits = yr != null ? yr >= y0 - 2 && yr <= y1 + 2 : lastSceneOf.get(p.id) === sc.id;
            if (fits) photos.push(m);
          }
        }
        const history = (sc.story_ids || []).map((id) => storyById.get(id)).filter((st): st is Story => Boolean(st));
        return { scene: sc, people, points: Array.from(points.values()), lines, records: records.slice(0, 6), photos: photos.slice(0, 4), history };
      }),
    [scenes, data.people, data.sources, lastSceneOf, storyById]
  );

  const current = sceneData[active];
  const transform = useMemo(() => {
    if (!current) return { x: 0, y: 0, k: 1 };
    const k = zoomToK(current.scene.focus.zoom);
    const c = projectMiller(current.scene.focus.lng, current.scene.focus.lat);
    return { k, x: size.w / 2 - c.x * k, y: size.h / 2 - c.y * k };
  }, [current, size]);

  if (scenes.length === 0) {
    return <div className="flex h-full items-center justify-center text-sm text-[#6B675E]">No chapters yet.</div>;
  }

  return (
    <div className="flex h-full w-full flex-col bg-[#FAF9F5] lg:flex-row">
      {/* Reading column */}
      <div ref={scrollRef} className="order-2 h-1/2 overflow-y-auto lg:order-1 lg:h-full lg:w-[44%] lg:min-w-[420px]">
        <div className="mx-auto max-w-[560px] px-6 pb-[50vh] pt-24 sm:px-10">
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#7A756C]">The family story</p>
          <h1 className="mt-2 font-serif text-4xl font-semibold leading-tight text-[#1D1C1A]">From four corners of Europe to New York</h1>
          {sceneData.map(({ scene, people, records, photos, history }, i) => (
            <section
              key={scene.id}
              ref={(el) => {
                sceneRefs.current[i] = el;
              }}
              className={`mt-24 transition-opacity duration-500 ${i === active ? "opacity-100" : "opacity-45"}`}
            >
              <p className="text-xs font-medium tabular-nums text-[#8B6848]">
                {scene.years[0]} to {scene.years[1]}
              </p>
              <h2 className="mt-1 font-serif text-[28px] font-semibold leading-snug text-[#1D1C1A]">{scene.title}</h2>
              <div className="mt-4 space-y-4 text-[15.5px] leading-[1.75] text-[#2B2926]">
                {scene.body.split("\n\n").map((para, j) => (
                  <p key={j}>{para}</p>
                ))}
              </div>

              {history.length > 0 && (
                <div className="mt-6 space-y-2">
                  {history.map((st) => {
                    const open = openStory === st.id;
                    return (
                      <div key={st.id} className="rounded-xl border border-black/[0.08] bg-white">
                        <button
                          onClick={() => setOpenStory(open ? null : st.id)}
                          className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left"
                          aria-expanded={open}
                        >
                          <span>
                            <span className="block text-[11px] font-medium uppercase tracking-[0.06em] text-[#8B6848]">History</span>
                            <span className="mt-0.5 block font-serif text-[17px] font-semibold leading-snug text-[#1D1C1A]">{st.title}</span>
                            {!open && st.summary && <span className="mt-1 block text-[13px] leading-snug text-[#5A564F]">{st.summary}</span>}
                          </span>
                          <span className="mt-1 text-lg leading-none text-[#7A756C]">{open ? "\u2212" : "+"}</span>
                        </button>
                        {open && (
                          <div className="border-t border-black/[0.06] px-4 pb-4 pt-3">
                            <div className="space-y-3 text-[14.5px] leading-[1.7] text-[#2B2926]">
                              {st.body.split("\n\n").map((para, j) => (
                                <p key={j}>{para}</p>
                              ))}
                            </div>
                            {st.source_ids.length > 0 && (
                              <ul className="mt-3 space-y-1 text-[12px] text-[#6B675E]">
                                {st.source_ids.map((sid) => {
                                  const src = data.sources[sid];
                                  if (!src) return null;
                                  return (
                                    <li key={sid}>
                                      <a href={src.url} target="_blank" rel="noreferrer" className="underline decoration-black/20 underline-offset-2 hover:text-[#1D1C1A]">
                                        {src.title}
                                      </a>
                                      {src.repository ? `, ${src.repository}` : ""}
                                    </li>
                                  );
                                })}
                              </ul>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {photos.length > 0 && (
                <div className="mt-6 grid grid-cols-2 gap-3">
                  {photos.map((m) => (
                    <button
                      key={m.file}
                      onClick={() => onOpenArtifactFile(m.file)}
                      className="group overflow-hidden rounded-xl border border-black/[0.06] bg-white text-left"
                    >
                      <img src={m.file} alt={m.caption} className="h-40 w-full object-cover transition group-hover:scale-[1.02]" loading="lazy" />
                      <span className="block px-3 py-2 text-[12px] leading-snug text-[#4F4B44]">{m.caption}</span>
                    </button>
                  ))}
                </div>
              )}

              {records.length > 0 && (
                <div className="mt-6">
                  <h3 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#7A756C]">In the records</h3>
                  <div className="mt-1 grid grid-cols-2 gap-3">
                    {records.map((r) => (
                      <div key={r.image.file}>
                        <RecordThumb image={r.image} title={r.title} onOpen={() => setOpenRecord(r)} />
                        <p className="mt-1.5 line-clamp-2 text-[11.5px] leading-snug text-[#6B675E]">{r.title}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {people.length > 0 && (
                <div className="mt-6 flex flex-wrap gap-2">
                  {people.map((p) => {
                    const pal = getBranchPalette(p);
                    return (
                      <button
                        key={p.id}
                        onClick={() => onSelectPerson(p.id)}
                        className="inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-white py-1 pl-1 pr-3 text-[12.5px] text-[#2B2926] hover:border-black/20"
                      >
                        <span
                          className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-semibold"
                          style={{ background: pal.fillSoft, color: pal.ink }}
                        >
                          {initialsOf(p.name)}
                        </span>
                        {p.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          ))}
        </div>
      </div>

      {/* Map */}
      <div ref={mapRef} className="relative order-1 h-1/2 overflow-hidden bg-[#DCE7EB] lg:order-2 lg:h-full lg:flex-1">
        <svg className="h-full w-full">
          <g
            style={{
              transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.k})`,
              transition: "transform 1100ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            <rect x={-2000} y={-2000} width={MAP_W * 3} height={5000} fill="#DCE7EB" />
            {world &&
              world.countries.map((d, i) => (
                <path key={i} d={d} fill="#FAF9F5" stroke="#D5D2C8" strokeWidth={0.6} vectorEffect="non-scaling-stroke" />
              ))}
            {current?.lines.map((l) => {
              const mx = (l.x1 + l.x2) / 2;
              const my = (l.y1 + l.y2) / 2;
              const dx = l.x2 - l.x1;
              const dy = l.y2 - l.y1;
              return (
                <path
                  key={l.key}
                  d={`M ${l.x1} ${l.y1} Q ${mx - dy * 0.2} ${my - Math.abs(dx) * 0.18} ${l.x2} ${l.y2}`}
                  fill="none"
                  stroke={l.color}
                  strokeWidth={2.2}
                  strokeOpacity={0.8}
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              );
            })}
          </g>
        </svg>
        <div className="pointer-events-none absolute inset-0">
          {current?.points.map((pt) => {
            const sx = pt.x * transform.k + transform.x;
            const sy = pt.y * transform.k + transform.y;
            return (
              <div
                key={`${current.scene.id}-${pt.key}`}
                className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
                style={{ left: sx, top: sy, transition: "left 1100ms cubic-bezier(0.22,1,0.36,1), top 1100ms cubic-bezier(0.22,1,0.36,1)" }}
              >
                <span className="h-3.5 w-3.5 rounded-full border-2 border-white shadow" style={{ background: pt.color }} />
                <span className="mt-1 whitespace-nowrap rounded-full bg-[#FAF9F5]/90 px-2 py-0.5 text-[11px] font-medium text-[#242C30] shadow-sm">
                  {pt.town}
                </span>
              </div>
            );
          })}
        </div>
        {current && (
          <div className="pointer-events-none absolute left-6 top-20 font-serif text-5xl font-semibold tabular-nums text-[#3F4E54]/60">
            {current.scene.years[0]}
          </div>
        )}
        <div className="absolute bottom-6 right-6 flex gap-1.5">
          {sceneData.map(({ scene }, i) => (
            <button
              key={scene.id}
              aria-label={scene.title}
              title={scene.title}
              onClick={() => sceneRefs.current[i]?.scrollIntoView({ behavior: "smooth", block: "start" })}
              className={`h-2 rounded-full transition-all ${i === active ? "w-6 bg-[#3F4E54]" : "w-2 bg-[#3F4E54]/30 hover:bg-[#3F4E54]/60"}`}
            />
          ))}
        </div>
      </div>

      {openRecord && <RecordViewer image={openRecord.image} title={openRecord.title} onClose={() => setOpenRecord(null)} />}
    </div>
  );
}
