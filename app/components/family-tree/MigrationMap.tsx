import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { extractYear, getBranchPalette, initialsOf, relationshipToRoot } from "./helpers";
import { Calendar, ChevronDown, ChevronRight, Maximize2, Minus, Plus, Search, X } from "./icons";
import type { FamilyDataset, MediaItem, Person, WorldPathsData } from "./types";

interface MigrationMapProps {
  data: FamilyDataset;
  worldPathsUrl?: string;
  initialSelectedPlace?: string | null;
  onSelectPerson: (id: string) => void;
  onOpenArtifactFile: (file: string) => void;
}

interface PlaceRecordEvent {
  person: Person;
  kind: string;
  date: string;
  year: number | null;
  rawPlace: string;
}

interface PlaceNode {
  id: string;
  town: string;
  region: string;
  lat: number;
  lng: number;
  x: number;
  y: number;
  events: PlaceRecordEvent[];
  peopleIds: Set<string>;
  images: MediaItem[];
  minYear: number | null;
  maxYear: number | null;
}

interface ClusterBubble {
  id: string;
  label: string;
  x: number;
  y: number;
  nodes: PlaceNode[];
  eventCount: number;
  peopleCount: number;
}

interface JourneySegment {
  key: string;
  from: string;
  to: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  year: number | null;
  color: string;
  people: string[];
}

const MAP_W = 2000;
const MAP_H = 1100;

export function milesBetween(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const r = Math.PI / 180;
  const a = Math.sin(((lat2 - lat1) * r) / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(((lng2 - lng1) * r) / 2) ** 2;
  return 3959 * 2 * Math.asin(Math.sqrt(a));
}

export function projectMiller(lng: number, lat: number): { x: number; y: number } {
  const cLat = Math.max(-58, Math.min(74, lat));
  const x = ((lng + 180) / 360) * MAP_W;
  const rad = (cLat * Math.PI) / 180;
  const merc = Math.log(Math.tan(Math.PI / 4 + 0.4 * rad)) / 0.8;
  const minM = Math.log(Math.tan(Math.PI / 4 + 0.4 * ((-58 * Math.PI) / 180))) / 0.8;
  const maxM = Math.log(Math.tan(Math.PI / 4 + 0.4 * ((74 * Math.PI) / 180))) / 0.8;
  const y = (1 - (merc - minM) / (maxM - minM)) * MAP_H;
  return { x, y };
}

export function normalizeTown(rawPlace: string): { town: string; region: string } {
  const cleaned = rawPlace
    .replace(/\(Cert\s*#[^)]+\)/gi, "")
    .replace(/\(Find a Grave[^)]+\)/gi, "")
    .replace(/\(Sec[^)]+\)/gi, "")
    .replace(/\(Wilkomirer[^)]+\)/gi, "")
    .replace(/\(55 yrs[^)]+\)/gi, "")
    .trim();

  if (/arrived.*ellis|arrived.*new york/i.test(cleaned)) {
    return { town: "Ellis Island", region: "New York Harbor, USA" };
  }
  if (/arrived.*philadelphia/i.test(cleaned)) {
    return { town: "Philadelphia", region: "Pennsylvania, USA" };
  }

  const parts = cleaned.split(",").map((s) => s.trim()).filter(Boolean);
  if (parts.length === 0) return { town: cleaned, region: "" };

  let first = parts[0];
  // Group street addresses into their borough/town so neighborhood clusters feel cohesive like Tyler's Sorel-Tracy!
  if (/^\d+|[0-9]{2}-[0-9]{2}|avenue|street|st\.|drive|place|road|rd\.|crescent|house #/i.test(first) && parts.length >= 2) {
    first = parts[1];
  }
  if (/kings county|^brooklyn/i.test(first)) first = "Brooklyn";
  if (/middle village/i.test(cleaned)) first = "Middle Village";
  if (/richmond hill/i.test(cleaned)) first = "Richmond Hill";
  if (/calvary cemetery|woodside/i.test(cleaned)) first = "Woodside (Calvary)";
  if (/mount zion|maspeth/i.test(cleaned)) first = "Maspeth (Mount Zion)";
  if (/calverton/i.test(cleaned)) first = "Calverton";
  if (/pinelawn|farmingdale/i.test(cleaned)) first = "East Farmingdale";
  if (/star of david|north lauderdale|fort lauderdale/i.test(cleaned)) first = "Fort Lauderdale";
  if (/elmont|hempstead/i.test(cleaned)) first = "Elmont & Hempstead";
  if (/parco|altofonte/i.test(cleaned)) first = "Altofonte (Parco)";
  if (/campobello/i.test(cleaned)) first = "Campobello di Mazara";
  if (/castelvetrano/i.test(cleaned)) first = "Castelvetrano";
  if (/grafenhausen/i.test(cleaned)) first = "Grafenhausen";
  if (/aixheim/i.test(cleaned)) first = "Aixheim";
  if (/weigheim/i.test(cleaned)) first = "Weigheim";
  if (/dotternhausen/i.test(cleaned)) first = "Dotternhausen";
  if (/gelvonai|yelwann|wilna|vilnius/i.test(cleaned)) first = "Gelvonai & Vilnius";
  if (/hungary/i.test(first)) first = "Hungary";
  if (/poland|russian empire/i.test(first)) first = "Poland (Russian Empire)";

  const region = parts.slice(1, 3).join(", ") || parts[parts.length - 1] || "";
  return { town: first, region };
}

type EraKey = "all" | "1600-1750" | "1750-1870" | "1870-1925" | "1925-present";

const ERA_OPTIONS: Array<{ key: EraKey; label: string; min: number; max: number }> = [
  { key: "all", label: "All years", min: 0, max: 9999 },
  { key: "1600-1750", label: "1600 – 1750", min: 1600, max: 1750 },
  { key: "1750-1870", label: "1750 – 1870", min: 1750, max: 1870 },
  { key: "1870-1925", label: "1870 – 1925", min: 1870, max: 1925 },
  { key: "1925-present", label: "1925 – Present", min: 1925, max: 2030 },
];

export function MigrationMap({
  data,
  worldPathsUrl = "/family-tree/data/world-paths.json",
  initialSelectedPlace,
  onSelectPerson,
  onOpenArtifactFile,
}: MigrationMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [world, setWorld] = useState<WorldPathsData | null>(null);
  const [era, setEra] = useState<EraKey>("all");
  const [eraMenuOpen, setEraMenuOpen] = useState(false);
  const [selectedNodeIds, setSelectedNodeIds] = useState<string[] | null>(null);
  const [placeFilter, setPlaceFilter] = useState("");
  const [transform, setTransform] = useState({ x: 0, y: 0, k: 1.15 });
  const [animating, setAnimating] = useState(false);
  const [showJourneys, setShowJourneys] = useState(true);
  const [playYear, setPlayYear] = useState<number | null>(null);
  const playTimer = useRef<number | null>(null);

  const dragRef = useRef<{ dragging: boolean; moved: boolean; sx: number; sy: number; ox: number; oy: number }>({
    dragging: false,
    moved: false,
    sx: 0,
    sy: 0,
    ox: 0,
    oy: 0,
  });

  useEffect(() => {
    fetch(worldPathsUrl)
      .then((r) => r.json())
      .then((w: WorldPathsData) => setWorld(w))
      .catch(() => {});
  }, [worldPathsUrl]);

  const placeNodes = useMemo<PlaceNode[]>(() => {
    const eraCfg = ERA_OPTIONS.find((e) => e.key === era) || ERA_OPTIONS[0];
    const byTown = new Map<string, PlaceNode>();

    const addEvent = (p: Person, kind: string, date?: string | null, place?: string | null, lat?: number | null, lng?: number | null) => {
      if (!place || lat == null || lng == null) return;
      const yr = extractYear(date);
      if (era !== "all") {
        if (!yr || yr < eraCfg.min || yr > eraCfg.max) return;
      }
      if (playYear != null && (yr == null || yr > playYear)) return;
      const { town, region } = normalizeTown(place);
      const existing = byTown.get(town);
      const pt = projectMiller(lng, lat);
      const node: PlaceNode =
        existing || {
          id: town,
          town,
          region,
          lat,
          lng,
          x: pt.x,
          y: pt.y,
          events: [],
          peopleIds: new Set<string>(),
          images: [],
          minYear: null,
          maxYear: null,
        };

      node.events.push({
        person: p,
        kind,
        date: date || "",
        year: yr,
        rawPlace: place,
      });
      node.peopleIds.add(p.id);
      if (yr != null) {
        node.minYear = node.minYear == null ? yr : Math.min(node.minYear, yr);
        node.maxYear = node.maxYear == null ? yr : Math.max(node.maxYear, yr);
      }
      for (const m of p.media || []) {
        if (!node.images.some((im) => im.file === m.file)) {
          node.images.push(m);
        }
      }
      byTown.set(town, node);
    };

    for (const p of Object.values(data.people)) {
      if (p.living) continue;
      addEvent(p, "Birth", p.birth?.date, p.birth?.place, p.birth?.lat, p.birth?.lng);
      for (const r of p.residences || []) {
        const isArr = /arrived|ellis|philadelphia/i.test(r.place || "");
        addEvent(p, isArr ? "Arrival" : "Residence", r.date, r.place, r.lat, r.lng);
      }
      addEvent(p, "Death", p.death?.date, p.death?.place, p.death?.lat, p.death?.lng);
      addEvent(p, "Burial", p.burial?.date, p.burial?.place, p.burial?.lat, p.burial?.lng);
    }

    return Array.from(byTown.values()).sort((a, b) => b.events.length - a.events.length);
  }, [data.people, era, playYear]);

  // Life journeys: each person's birth -> residences -> death, in date order, as map segments.
  const journeySegments = useMemo(() => {
    const eraCfg = ERA_OPTIONS.find((e) => e.key === era) || ERA_OPTIONS[0];
    const merged = new Map<string, JourneySegment>();
    for (const p of Object.values(data.people)) {
      if (p.living) continue;
      const pts: Array<{ town: string; lat: number; lng: number; year: number | null; order: number }> = [];
      const push = (ev: { date?: string | null; place?: string | null; lat?: number | null; lng?: number | null } | null | undefined, order: number) => {
        if (!ev || !ev.place || ev.lat == null || ev.lng == null) return;
        pts.push({ town: normalizeTown(ev.place).town, lat: ev.lat, lng: ev.lng, year: extractYear(ev.date), order });
      };
      push(p.birth, 0);
      (p.residences || []).forEach((r) => push(r, 1));
      push(p.death, 2);
      const birthYear = extractYear(p.birth?.date);
      pts.sort((a, b) => {
        const ya = a.year ?? (a.order === 0 ? birthYear ?? -1 : a.order === 2 ? 9999 : 5000);
        const yb = b.year ?? (b.order === 0 ? birthYear ?? -1 : b.order === 2 ? 9999 : 5000);
        return ya - yb || a.order - b.order;
      });
      const path = pts.filter((pt, i) => i === 0 || pt.town !== pts[i - 1].town);
      const palette = getBranchPalette(p);
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1];
        const b = path[i];
        if (milesBetween(a.lat, a.lng, b.lat, b.lng) < 100) continue;
        const year = b.year ?? a.year;
        if (era !== "all" && (year == null || year < eraCfg.min || year > eraCfg.max)) continue;
        const key = `${a.town}|${b.town}|${palette.key}`;
        const cur = merged.get(key);
        if (cur) {
          cur.people.push(p.name);
          if (year != null) cur.year = cur.year == null ? year : Math.min(cur.year, year);
        } else {
          const pa = projectMiller(a.lng, a.lat);
          const pb = projectMiller(b.lng, b.lat);
          merged.set(key, { key, from: a.town, to: b.town, x1: pa.x, y1: pa.y, x2: pb.x, y2: pb.y, year, color: palette.accent, people: [p.name] });
        }
      }
    }
    return Array.from(merged.values());
  }, [data.people, era]);

  const journeyYears = useMemo(() => {
    const ys = journeySegments.map((s) => s.year).filter((y): y is number => y != null);
    return ys.length ? { min: Math.min(...ys), max: Math.max(...ys) } : null;
  }, [journeySegments]);

  const stopPlay = useCallback(() => {
    if (playTimer.current != null) window.clearInterval(playTimer.current);
    playTimer.current = null;
  }, []);

  const startPlay = useCallback(() => {
    if (!journeyYears) return;
    stopPlay();
    setShowJourneys(true);
    const from = Math.max(journeyYears.min, 1650);
    setPlayYear(from);
    playTimer.current = window.setInterval(() => {
      setPlayYear((y) => {
        const next = (y ?? from) + (y != null && y < 1850 ? 4 : 1);
        if (next > Math.min(journeyYears.max, 2000)) {
          stopPlay();
          return null;
        }
        return next;
      });
    }, 110);
  }, [journeyYears, stopPlay]);

  useEffect(() => stopPlay, [stopPlay]);

  const fitAtlanticCorridor = useCallback((animate = true) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    // Frame North America (-108) across the Atlantic to Eastern Europe (+28), lat 24..58
    const pLeft = projectMiller(-112, 58);
    const pRight = projectMiller(32, 24);
    const spanW = pRight.x - pLeft.x;
    const spanH = pRight.y - pLeft.y;
    const k = Math.max(0.7, Math.min(4.0, Math.min((rect.width * 0.86) / spanW, (rect.height * 0.8) / spanH)));
    const midX = (pLeft.x + pRight.x) / 2;
    const midY = (pLeft.y + pRight.y) / 2;
    if (animate) {
      setAnimating(true);
      window.setTimeout(() => setAnimating(false), 400);
    }
    setTransform({
      k,
      x: rect.width / 2 - midX * k,
      y: rect.height / 2 - midY * k,
    });
  }, []);

  useEffect(() => {
    fitAtlanticCorridor(false);
    const onResize = () => fitAtlanticCorridor(false);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [fitAtlanticCorridor]);

  // Focus when jumped from Cmd+K search
  useEffect(() => {
    if (!initialSelectedPlace || placeNodes.length === 0) return;
    const hit = placeNodes.find((n) => n.town.toLowerCase().includes(initialSelectedPlace.toLowerCase()));
    if (!hit) return;
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const targetK = 9.5;
    const screenX = rect.width > 900 ? (rect.width - 420) * 0.5 : rect.width * 0.5;
    setSelectedNodeIds([hit.id]);
    setAnimating(true);
    window.setTimeout(() => setAnimating(false), 450);
    setTransform({
      k: targetK,
      x: screenX - hit.x * targetK,
      y: rect.height * 0.5 - hit.y * targetK,
    });
  }, [initialSelectedPlace, placeNodes]);

  // Smooth wheel zoom & pan
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.011 : 0.0024));
      setTransform((prev) => {
        const nextK = Math.max(0.55, Math.min(28, prev.k * factor));
        const wx = (mx - prev.x) / prev.k;
        const wy = (my - prev.y) / prev.k;
        return {
          k: nextK,
          x: mx - wx * nextK,
          y: my - wy * nextK,
        };
      });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  // Screen-space greedy clustering so overlapping bubbles merge cleanly at world zoom and split as you zoom in!
  const clusters = useMemo<ClusterBubble[]>(() => {
    const minScreenDist = 38; // px
    const list: ClusterBubble[] = [];

    for (const node of placeNodes) {
      const sx = node.x * transform.k;
      const sy = node.y * transform.k;
      let merged = false;
      for (const c of list) {
        const cx = c.x * transform.k;
        const cy = c.y * transform.k;
        if (Math.hypot(sx - cx, sy - cy) < minScreenDist) {
          c.nodes.push(node);
          c.eventCount += node.events.length;
          // Weighted centroid toward largest town
          const w1 = c.eventCount - node.events.length;
          const w2 = node.events.length;
          c.x = (c.x * w1 + node.x * w2) / (w1 + w2);
          c.y = (c.y * w1 + node.y * w2) / (w1 + w2);
          const pSet = new Set<string>();
          for (const n of c.nodes) n.peopleIds.forEach((id) => pSet.add(id));
          c.peopleCount = pSet.size;
          merged = true;
          break;
        }
      }
      if (!merged) {
        list.push({
          id: node.id,
          label: node.town,
          x: node.x,
          y: node.y,
          nodes: [node],
          eventCount: node.events.length,
          peopleCount: node.peopleIds.size,
        });
      }
    }
    return list;
  }, [placeNodes, transform.k]);

  const activePlaceNodes = useMemo(() => {
    if (!selectedNodeIds || selectedNodeIds.length === 0) return null;
    const found = placeNodes.filter((n) => selectedNodeIds.includes(n.id));
    return found.length > 0 ? found : null;
  }, [selectedNodeIds, placeNodes]);

  const activePlaceData = useMemo(() => {
    if (!activePlaceNodes) return null;
    const primary = activePlaceNodes[0];
    const allEvs = activePlaceNodes.flatMap((n) => n.events);
    const peopleMap = new Map<string, { person: Person; events: PlaceRecordEvent[] }>();
    for (const ev of allEvs) {
      const cur = peopleMap.get(ev.person.id) || { person: ev.person, events: [] };
      cur.events.push(ev);
      peopleMap.set(ev.person.id, cur);
    }
    const q = placeFilter.trim().toLowerCase();
    const groupedPeople = Array.from(peopleMap.values())
      .filter((entry) => {
        if (!q) return true;
        return (
          entry.person.name.toLowerCase().includes(q) ||
          entry.events.some((e) => `${e.date} ${e.kind} ${e.rawPlace}`.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => (a.person.ahnentafel ?? 99999) - (b.person.ahnentafel ?? 99999));

    const years = allEvs.map((e) => e.year).filter((y): y is number => y != null);
    const minY = years.length ? Math.min(...years) : null;
    const maxY = years.length ? Math.max(...years) : null;
    const imgs: MediaItem[] = [];
    for (const n of activePlaceNodes) {
      for (const im of n.images) {
        if (!imgs.some((x) => x.file === im.file)) imgs.push(im);
      }
    }

    return {
      title: activePlaceNodes.length === 1 ? primary.town : `${primary.town} area`,
      subtitle: [primary.region, minY && maxY ? (minY === maxY ? `${minY}` : `${minY} – ${maxY}`) : ""]
        .filter(Boolean)
        .join(", "),
      peopleCount: peopleMap.size,
      eventCount: allEvs.length,
      nearbyTowns: activePlaceNodes.length > 1 ? activePlaceNodes.map((n) => n.town) : [],
      images: imgs.slice(0, 6),
      groupedPeople,
    };
  }, [activePlaceNodes, placeFilter]);

  const zoomStep = (dir: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    setAnimating(true);
    window.setTimeout(() => setAnimating(false), 260);
    setTransform((prev) => {
      const factor = dir > 0 ? 1.45 : 1 / 1.45;
      const nextK = Math.max(0.55, Math.min(28, prev.k * factor));
      const wx = (cx - prev.x) / prev.k;
      const wy = (cy - prev.y) / prev.k;
      return {
        k: nextK,
        x: cx - wx * nextK,
        y: cy - wy * nextK,
      };
    });
  };

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full select-none overflow-hidden bg-[#DCE7EB] cursor-grab active:cursor-grabbing"
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        dragRef.current = {
          dragging: true,
          moved: false,
          sx: e.clientX,
          sy: e.clientY,
          ox: transform.x,
          oy: transform.y,
        };
      }}
      onPointerMove={(e) => {
        if (!dragRef.current.dragging) return;
        const dx = e.clientX - dragRef.current.sx;
        const dy = e.clientY - dragRef.current.sy;
        if (Math.hypot(dx, dy) > 4) dragRef.current.moved = true;
        setTransform((prev) => ({
          ...prev,
          x: dragRef.current.ox + dx,
          y: dragRef.current.oy + dy,
        }));
      }}
      onPointerUp={() => {
        dragRef.current.dragging = false;
      }}
      onPointerLeave={() => {
        dragRef.current.dragging = false;
      }}
      onClick={() => {
        if (!dragRef.current.moved) {
          setEraMenuOpen(false);
        }
      }}
    >
      {/* Vector Cartographic Canvas */}
      <svg className="h-full w-full">
        <g
          style={{
            transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.k})`,
            transition: animating ? "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)" : "none",
          }}
        >
          {/* Ocean backdrop */}
          <rect x={-2000} y={-2000} width={6000} height={5000} fill="#DCE7EB" />

          {/* Natural Earth 50m Landmasses & Country Borders */}
          {world && (
            <g>
              {world.countries.map((d, i) => (
                <path
                  key={i}
                  d={d}
                  fill="#FAF9F5"
                  stroke="#D5D2C8"
                  strokeWidth={Math.max(0.06, 0.75 / transform.k)}
                  strokeLinejoin="round"
                />
              ))}
              {world.states.map((d, i) => (
                <path
                  key={`s-${i}`}
                  d={d}
                  fill="none"
                  stroke="#E2DFD5"
                  strokeWidth={Math.max(0.04, 0.55 / transform.k)}
                />
              ))}
            </g>
          )}

          {showJourneys &&
            journeySegments.map((seg) => {
              if (playYear != null && (seg.year == null || seg.year > playYear)) return null;
              const mx = (seg.x1 + seg.x2) / 2;
              const my = (seg.y1 + seg.y2) / 2;
              const dx = seg.x2 - seg.x1;
              const dy = seg.y2 - seg.y1;
              const bend = Math.min(0.28, 0.18 + Math.hypot(dx, dy) / 4000);
              const cx = mx - dy * bend;
              const cy = my + dx * bend * (dx > 0 ? -1 : 1) * 0.6 - Math.abs(dx) * 0.08;
              const fresh = playYear != null && seg.year != null && playYear - seg.year < 6;
              return (
                <path
                  key={seg.key}
                  d={`M ${seg.x1} ${seg.y1} Q ${cx} ${cy} ${seg.x2} ${seg.y2}`}
                  fill="none"
                  stroke={seg.color}
                  strokeOpacity={fresh ? 0.95 : 0.55}
                  strokeWidth={Math.min(3.2, 1.1 + Math.sqrt(seg.people.length) * 0.5) * (fresh ? 1.6 : 1)}
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                >
                  <title>{`${seg.from} to ${seg.to}${seg.year ? `, ${seg.year}` : ""}: ${seg.people.slice(0, 6).join(", ")}${seg.people.length > 6 ? ` and ${seg.people.length - 6} more` : ""}`}</title>
                </path>
              );
            })}
        </g>
      </svg>

      {playYear != null && (
        <div className="pointer-events-none absolute left-6 top-24 font-serif text-6xl font-semibold tracking-tight text-[#3F4E54]/70">
          {playYear}
        </div>
      )}

      {/* Crisp HTML Overlay for Proportional Count Pins (never blurry at any zoom!) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {clusters.map((c) => {
          const sx = c.x * transform.k + transform.x;
          const sy = c.y * transform.k + transform.y;
          if (sx < -80 || sy < -80 || sx > 3200 || sy > 2200) return null;

          const isSelected =
            selectedNodeIds != null && c.nodes.some((n) => selectedNodeIds.includes(n.id));
          const size = Math.min(54, Math.max(26, 22 + Math.sqrt(c.peopleCount) * 4.2));

          return (
            <button
              key={c.id}
              onClick={(e) => {
                e.stopPropagation();
                if (dragRef.current.moved) return;
                // If multi-town cluster & still zoomed out, zoom in closer while also opening dossier!
                if (c.nodes.length > 1 && transform.k < 6) {
                  const el = containerRef.current;
                  if (el) {
                    const rect = el.getBoundingClientRect();
                    const nextK = Math.min(11, transform.k * 2.6);
                    const targetX = rect.width > 900 ? (rect.width - 420) * 0.5 : rect.width * 0.5;
                    setAnimating(true);
                    window.setTimeout(() => setAnimating(false), 420);
                    setTransform({
                      k: nextK,
                      x: targetX - c.x * nextK,
                      y: rect.height * 0.5 - c.y * nextK,
                    });
                  }
                }
                setPlaceFilter("");
                setSelectedNodeIds(c.nodes.map((n) => n.id));
              }}
              style={{
                left: `${sx}px`,
                top: `${sy}px`,
                transition: animating ? "left 420ms cubic-bezier(0.22,1,0.36,1), top 420ms cubic-bezier(0.22,1,0.36,1)" : "none",
              }}
              className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group focus:outline-none"
            >
              <span
                style={{ width: `${size}px`, height: `${size}px` }}
                className={`flex items-center justify-center rounded-full border-2 border-white text-xs font-semibold text-white shadow-[0_4px_14px_rgba(24,32,36,0.25)] transition group-hover:scale-110 ${
                  isSelected ? "bg-[#8B6848]" : "bg-[#3F4E54]"
                }`}
              >
                {c.peopleCount}
              </span>
              <span className="mt-1 whitespace-nowrap rounded-full bg-[#FAF9F5]/85 px-2 py-0.5 text-[11px] font-medium text-[#242C30] shadow-sm backdrop-blur-sm">
                {c.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Attribution */}
      <div className="pointer-events-none absolute bottom-2.5 left-1/2 -translate-x-1/2 text-[10px] text-[#6A787E]">
        Natural Earth 50m
      </div>

      {/* Bottom-Right Era Selector + Zoom Controls */}
      <div
        className={`fixed bottom-5 z-20 hidden items-center gap-2 transition-all sm:flex ${
          activePlaceData ? "right-[456px]" : "right-5"
        }`}
      >
        <button
          onClick={(e) => {
            e.stopPropagation();
            if (playYear != null) {
              stopPlay();
              setPlayYear(null);
            } else {
              startPlay();
            }
          }}
          className="inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-white/92 px-4 py-2 text-xs font-medium text-[#1D1C1A] shadow-[0_8px_28px_rgba(24,22,18,0.08)] backdrop-blur-md hover:bg-white"
        >
          {playYear != null ? "Stop" : "Play migrations"}
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            setShowJourneys((v) => !v);
          }}
          className={`inline-flex items-center gap-2 rounded-full border border-black/[0.08] px-4 py-2 text-xs font-medium shadow-[0_8px_28px_rgba(24,22,18,0.08)] backdrop-blur-md ${
            showJourneys ? "bg-[#3F4E54] text-white" : "bg-white/92 text-[#1D1C1A] hover:bg-white"
          }`}
        >
          Journeys
        </button>
        <div className="relative">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setEraMenuOpen((v) => !v);
            }}
            className="inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-white/92 px-4 py-2 text-xs font-medium text-[#1D1C1A] shadow-[0_8px_28px_rgba(24,22,18,0.08)] backdrop-blur-md hover:bg-white"
          >
            <Calendar className="h-3.5 w-3.5 text-[#6B675E]" />
            <span>{ERA_OPTIONS.find((e) => e.key === era)?.label}</span>
            <ChevronDown className="h-3.5 w-3.5 text-[#6B675E]" />
          </button>
          {eraMenuOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute bottom-11 right-0 w-44 rounded-2xl border border-black/10 bg-[#FAF9F5] p-1.5 shadow-xl"
            >
              {ERA_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  onClick={() => {
                    setEra(opt.key);
                    setEraMenuOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition ${
                    era === opt.key ? "bg-[#1D1C1A] font-medium text-white" : "text-[#3B3833] hover:bg-black/[0.05]"
                  }`}
                >
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 rounded-full border border-black/[0.08] bg-white/92 px-2 py-1 text-xs font-medium text-[#1D1C1A] shadow-[0_8px_28px_rgba(24,22,18,0.08)] backdrop-blur-md">
          <button
            onClick={() => zoomStep(-1)}
            className="rounded-full p-1.5 text-[#5C584F] hover:bg-black/[0.05] hover:text-[#1D1C1A]"
            aria-label="Zoom out map"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="w-14 text-center tabular-nums">{Math.round(transform.k * 100)}%</span>
          <button
            onClick={() => zoomStep(1)}
            className="rounded-full p-1.5 text-[#5C584F] hover:bg-black/[0.05] hover:text-[#1D1C1A]"
            aria-label="Zoom in map"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        <button
          onClick={() => fitAtlanticCorridor(true)}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-black/[0.08] bg-white/92 text-[#5C584F] shadow-[0_8px_28px_rgba(24,22,18,0.08)] backdrop-blur-md hover:bg-white hover:text-[#1D1C1A]"
          title="Fit all ancestral regions"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Floating Right Place Dossier Card (matches Tyler Beauchamp's Sorel-Tracy / La Visitation card!) */}
      {activePlaceData && (
        <aside
          onClick={(e) => e.stopPropagation()}
          className="fixed inset-x-3 bottom-3 top-16 z-30 flex flex-col overflow-hidden rounded-[28px] border border-black/[0.08] bg-[#FAF9F5]/96 text-[#1D1C1A] shadow-[0_24px_64px_rgba(24,22,18,0.16)] backdrop-blur-xl sm:inset-x-auto sm:bottom-4 sm:right-4 sm:top-4 sm:w-[426px]"
        >
          <div className="border-b border-black/[0.06] px-6 pb-4 pt-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                {activePlaceData.nearbyTowns.length > 1 && (
                  <div className="mb-1 text-xs text-[#7A756C]">
                    Includes {activePlaceData.nearbyTowns.slice(0, 3).join(", ")}
                  </div>
                )}
                <h2
                  style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
                  className="text-[34px] leading-[1.05] text-[#1D1C1A]"
                >
                  {activePlaceData.title}
                </h2>
                {activePlaceData.subtitle && (
                  <div className="mt-1 text-xs font-medium text-[#4F4B44]">{activePlaceData.subtitle}</div>
                )}
                <div className="mt-0.5 text-xs text-[#7A756C]">
                  {activePlaceData.peopleCount} {activePlaceData.peopleCount === 1 ? "person" : "people"},{" "}
                  {activePlaceData.eventCount} {activePlaceData.eventCount === 1 ? "event" : "events"}
                </div>
              </div>

              <button
                onClick={() => setSelectedNodeIds(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#6B675E] hover:bg-black/[0.06] hover:text-[#1D1C1A]"
                aria-label="Close place card"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {activePlaceData.images.length > 0 && (
              <div className="mt-4 flex gap-2.5 overflow-x-auto pb-1">
                {activePlaceData.images.map((im, i) => (
                  <button
                    key={i}
                    onClick={() => onOpenArtifactFile(im.file)}
                    className="h-20 w-28 shrink-0 overflow-hidden rounded-xl border border-black/10 bg-white p-1 shadow-sm transition hover:scale-[1.03]"
                  >
                    <img src={im.file} alt={im.caption} className="h-full w-full rounded-lg object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <h3
                style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
                className="text-[22px] text-[#1D1C1A]"
              >
                People &amp; events
              </h3>
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-[#EFECE4] px-3 py-2">
              <Search className="h-3.5 w-3.5 text-[#7A756C]" />
              <input
                value={placeFilter}
                onChange={(e) => setPlaceFilter(e.target.value)}
                placeholder="Filter by name, year, or event"
                className="w-full bg-transparent text-xs text-[#1D1C1A] placeholder:text-[#8A847A] focus:outline-none"
              />
            </div>

            <div className="divide-y divide-black/[0.06]">
              {activePlaceData.groupedPeople.map(({ person, events }) => {
                const pal = getBranchPalette(person);
                return (
                  <div key={person.id} className="py-3.5 first:pt-1">
                    <button
                      onClick={() => onSelectPerson(person.id)}
                      className="flex w-full items-center justify-between text-left group"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-medium"
                          style={{ backgroundColor: pal.fillSoft, color: pal.ink }}
                        >
                          <span style={{ fontFamily: "'Instrument Serif', Georgia, serif" }} className="text-sm italic">
                            {initialsOf(person.name)}
                          </span>
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-[#1D1C1A] group-hover:underline">
                            {person.name}
                          </div>
                          <div className="text-xs text-[#7A756C]">{relationshipToRoot(person)}</div>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-[#8A847A]" />
                    </button>

                    <div className="mt-2.5 space-y-1.5 pl-12 text-xs">
                      {events.map((ev, idx) => (
                        <div key={idx}>
                          <div className="font-medium text-[#2B2926]">
                            {[ev.date, ev.kind].filter(Boolean).join(" — ")}
                          </div>
                          <div className="text-[#7A756C]">{ev.rawPlace}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}
