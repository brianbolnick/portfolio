import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BRANCH_PALETTES,
  formatLifeSpan,
  getBranchPalette,
  initialsOf,
  primaryPortraitOf,
  relationshipToRoot,
} from "./helpers";
import type { Confidence, FamilyDataset, Person } from "./types";

export interface FanFocusRequest {
  personId: string;
  nonce: number;
}

interface FanChartProps {
  data: FamilyDataset;
  selectedId: string | null;
  maxGenLimit: number;
  branchFilter: string | null;
  focusRequest: FanFocusRequest | null;
  zoomPct: number;
  onZoomPctChange: (pct: number) => void;
  fitNonce: number;
  zoomStepNonce: { delta: number; nonce: number } | null;
  onSelectPerson: (id: string) => void;
}

interface WedgeItem {
  ahn: number;
  gen: number;
  a0: number; // degrees from 12 o'clock (-105..+105)
  a1: number;
  r0: number;
  r1: number;
  person: Person;
  conf: Confidence;
  fill: string;
  fillHover: string;
  ink: string;
}

const START_ANGLE = -102;
const END_ANGLE = 102;
const TOTAL_SPAN = END_ANGLE - START_ANGLE; // 204 deg crisp museum fan

function ringBounds(gen: number): [number, number] {
  // Gen 2 starts right outside center medallion (r=64)
  if (gen === 2) return [66, 134];
  if (gen === 3) return [136, 212];
  if (gen === 4) return [214, 298];
  const base = 300 + (gen - 5) * 90;
  return [base, base + 88];
}

function polar(cx: number, cy: number, r: number, angleDegFromTop: number) {
  const rad = ((angleDegFromTop - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArcWedge(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number): string {
  const p0 = polar(cx, cy, r1, a0);
  const p1 = polar(cx, cy, r1, a1);
  const p2 = polar(cx, cy, r0, a1);
  const p3 = polar(cx, cy, r0, a0);
  const large = a1 - a0 > 180 ? 1 : 0;
  return [
    `M ${p0.x.toFixed(2)} ${p0.y.toFixed(2)}`,
    `A ${r1} ${r1} 0 ${large} 1 ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `L ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `A ${r0} ${r0} 0 ${large} 0 ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

export function FanChart({
  data,
  selectedId,
  maxGenLimit,
  branchFilter,
  focusRequest,
  onZoomPctChange,
  fitNonce,
  zoomStepNonce,
  onSelectPerson,
}: FanChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [transform, setTransform] = useState({ x: 0, y: 0, k: 0.48 });
  const [isAnimating, setIsAnimating] = useState(false);
  const [hovered, setHovered] = useState<{
    person: Person;
    clientX: number;
    clientY: number;
  } | null>(null);

  const dragRef = useRef<{
    dragging: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({ dragging: false, moved: false, startX: 0, startY: 0, origX: 0, origY: 0 });

  const { wedges, byIdWedge, maxPopulatedGen } = useMemo(() => {
    const byAhn = new Map<number, Person>();
    let maxG = 1;
    for (const p of Object.values(data.people)) {
      if (p.ahnentafel && p.ahnentafel >= 1) {
        byAhn.set(p.ahnentafel, p);
        if (p.generation > maxG) maxG = p.generation;
      }
    }

    const linkByParent = new Map<string, Confidence>();
    for (const l of data.links) {
      if (l.confidence !== "disproven") {
        linkByParent.set(l.parent_id, l.confidence);
      }
    }

    const list: WedgeItem[] = [];
    const byId = new Map<string, WedgeItem>();

    for (const [ahn, person] of byAhn.entries()) {
      if (ahn === 1) continue;
      const gen = person.generation;
      if (gen > maxGenLimit) continue;
      if (branchFilter && person.branch !== branchFilter && gen >= 3) continue;

      const slots = Math.pow(2, gen - 1);
      const idx = ahn - slots;
      if (idx < 0 || idx >= slots) continue;

      const step = TOTAL_SPAN / slots;
      const a0 = START_ANGLE + idx * step;
      const a1 = a0 + step;
      const [r0, r1] = ringBounds(gen);

      const pal = getBranchPalette(person);
      // Subtle lightening in deeper rings so outer generations feel airy like parchment strata
      const item: WedgeItem = {
        ahn,
        gen,
        a0,
        a1,
        r0,
        r1,
        person,
        conf: linkByParent.get(person.id) ?? "proven",
        fill: gen >= 7 ? pal.fillSoft : pal.fill,
        fillHover: pal.fillHover,
        ink: pal.ink,
      };
      list.push(item);
      byId.set(person.id, item);
    }

    list.sort((a, b) => a.gen - b.gen || a.ahn - b.ahn);
    return { wedges: list, byIdWedge: byId, maxPopulatedGen: Math.min(maxG, maxGenLimit) };
  }, [data.people, data.links, maxGenLimit, branchFilter]);

  const fitCanvas = useCallback(
    (animate = true) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const [, outerR] = ringBounds(Math.max(4, maxPopulatedGen));
      // Fan extends left/right by outerR * sin(102°) ≈ outerR, up by outerR, down by outerR * cos(102°) + hub ≈ 180
      const contentW = outerR * 2.04;
      const contentH = outerR * 1.24 + 90;
      const padX = rect.width * 0.88;
      const padY = (rect.height - 110) * 0.9;
      const k = Math.max(0.18, Math.min(1.25, Math.min(padX / contentW, padY / contentH)));
      // Place hub (0,0) in lower-middle of screen so the 204° upward fan centers harmoniously
      const cx = rect.width / 2;
      const cy = rect.height * 0.5 + outerR * k * 0.34;
      if (animate) {
        setIsAnimating(true);
        window.setTimeout(() => setIsAnimating(false), 380);
      }
      setTransform({ x: cx, y: cy, k });
    },
    [maxPopulatedGen]
  );

  useEffect(() => {
    fitCanvas(false);
    const onResize = () => fitCanvas(false);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [fitCanvas]);

  useEffect(() => {
    if (fitNonce > 0) fitCanvas(true);
  }, [fitNonce, fitCanvas]);

  useEffect(() => {
    onZoomPctChange(Math.round(transform.k * 100));
  }, [transform.k, onZoomPctChange]);

  useEffect(() => {
    if (!zoomStepNonce) return;
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const anchorX = rect.width / 2;
    const anchorY = rect.height / 2;
    setIsAnimating(true);
    window.setTimeout(() => setIsAnimating(false), 240);
    setTransform((prev) => {
      const factor = zoomStepNonce.delta > 0 ? 1.28 : 1 / 1.28;
      const nextK = Math.max(0.15, Math.min(6.0, prev.k * factor));
      const wx = (anchorX - prev.x) / prev.k;
      const wy = (anchorY - prev.y) / prev.k;
      return {
        k: nextK,
        x: anchorX - wx * nextK,
        y: anchorY - wy * nextK,
      };
    });
  }, [zoomStepNonce]);

  // Smoothly focus onto a specific wedge when "Show in tree" is clicked
  useEffect(() => {
    if (!focusRequest) return;
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    // Shift slightly left of center if right card drawer is open on desktop
    const targetScreenX = rect.width > 900 ? (rect.width - 430) * 0.52 : rect.width * 0.5;
    const targetScreenY = rect.height * 0.48;

    if (focusRequest.personId === "A-1") {
      setIsAnimating(true);
      window.setTimeout(() => setIsAnimating(false), 450);
      setTransform({ x: targetScreenX, y: targetScreenY + 60, k: 0.95 });
      return;
    }

    const w = byIdWedge.get(focusRequest.personId);
    if (!w) return;
    const midA = (w.a0 + w.a1) / 2;
    const midR = (w.r0 + w.r1) / 2;
    const pt = polar(0, 0, midR, midA);

    // Choose zoom so even a Gen 12–13 thin wedge opens up wide enough to read clearly
    const arcSpanRad = ((w.a1 - w.a0) * Math.PI) / 180;
    const worldArcWidth = midR * arcSpanRad;
    const desiredScreenWidth = Math.max(64, Math.min(150, worldArcWidth * 1.4));
    const targetK = Math.max(0.75, Math.min(5.2, desiredScreenWidth / Math.max(6, worldArcWidth)));

    setIsAnimating(true);
    window.setTimeout(() => setIsAnimating(false), 460);
    setTransform({
      k: targetK,
      x: targetScreenX - pt.x * targetK,
      y: targetScreenY - pt.y * targetK,
    });
  }, [focusRequest, byIdWedge]);

  // Native non-passive wheel listener for buttery cursor-centered trackpad & mouse zoom
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      // Trackpad two-finger pan vs pinch/scroll zoom
      if (!e.ctrlKey && Math.abs(e.deltaX) > Math.abs(e.deltaY) * 0.8 && Math.abs(e.deltaX) > 2) {
        setTransform((prev) => ({ ...prev, x: prev.x - e.deltaX, y: prev.y - e.deltaY }));
        return;
      }

      const zoomIntensity = e.ctrlKey ? 0.011 : 0.0022;
      const factor = Math.exp(-e.deltaY * zoomIntensity);
      setTransform((prev) => {
        const nextK = Math.max(0.15, Math.min(6.5, prev.k * factor));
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

  const rootPerson = data.people["A-1"];
  const rootPortrait = rootPerson ? primaryPortraitOf(rootPerson) : null;

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full select-none overflow-hidden bg-[#FAF9F5] cursor-grab active:cursor-grabbing"
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        dragRef.current = {
          dragging: true,
          moved: false,
          startX: e.clientX,
          startY: e.clientY,
          origX: transform.x,
          origY: transform.y,
        };
      }}
      onPointerMove={(e) => {
        if (!dragRef.current.dragging) return;
        const dx = e.clientX - dragRef.current.startX;
        const dy = e.clientY - dragRef.current.startY;
        if (Math.hypot(dx, dy) > 4) dragRef.current.moved = true;
        setTransform((prev) => ({
          ...prev,
          x: dragRef.current.origX + dx,
          y: dragRef.current.origY + dy,
        }));
      }}
      onPointerUp={() => {
        dragRef.current.dragging = false;
      }}
      onPointerLeave={() => {
        dragRef.current.dragging = false;
        setHovered(null);
      }}
    >
      <svg className="h-full w-full">
        <g
          style={{
            transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.k})`,
            transition: isAnimating ? "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)" : "none",
          }}
        >
          {wedges.map((w) => {
            const d = describeArcWedge(0, 0, w.r0, w.r1, w.a0, w.a1);
            const isSel = selectedId === w.person.id;
            const isHov = hovered?.person.id === w.person.id;
            const midA = (w.a0 + w.a1) / 2;
            const midR = (w.r0 + w.r1) / 2;
            const spanDeg = w.a1 - w.a0;
            const spanRad = (spanDeg * Math.PI) / 180;

            // Apparent pixel dimensions at current zoom level!
            const pxTangential = midR * spanRad * transform.k;
            const pxRadial = (w.r1 - w.r0) * transform.k;

            // Fit labels to the wedge on screen (pattern from ourfamily.md's fan chart, MIT).
            // Inner rings read along the arc; outer rings read along the radius. Font shrinks
            // to fit the available length and the label is dropped below a readable size.
            const spanYears = formatLifeSpan(w.person);
            const pos = polar(0, 0, midR, midA);
            const SERIF_EM = 0.5; // average glyph width per em for the serif face
            const MIN_PX = 8.5;
            const basePx = w.gen <= 3 ? 15 : 13;
            const fitPx = (text: string, along: number, across: number, lines: number) =>
              Math.min(basePx, (along * 0.9) / Math.max(1, text.length * SERIF_EM), (across * 0.8) / (lines * 1.15));

            const parts = w.person.name.split(" ");
            const twoLine = parts.length > 1 ? [parts.slice(0, -1).join(" "), parts[parts.length - 1]] : [w.person.name];
            const longest = (ls: string[]) => ls.reduce((a, b) => (b.length > a.length ? b : a), "");
            const yearLine = spanYears && pxRadial >= 34 ? 1 : 0;
            let nameLines = [w.person.name];
            let tangentPx = fitPx(w.person.name, pxTangential, pxRadial, 1 + yearLine);
            if (tangentPx < MIN_PX + 2 && twoLine.length === 2) {
              const twoPx = fitPx(longest(twoLine), pxTangential, pxRadial, 2 + yearLine);
              if (twoPx > tangentPx) {
                nameLines = twoLine;
                tangentPx = twoPx;
              }
            }
            if (tangentPx < MIN_PX && w.gen <= 4 && parts.length > 1) {
              const short = `${parts[0][0]}. ${parts[parts.length - 1]}`;
              const shortPx = fitPx(short, pxTangential, pxRadial, 1);
              if (shortPx >= MIN_PX) {
                nameLines = [short];
                tangentPx = shortPx;
              }
            }
            const canShowTangentLabel = w.gen <= 5 && tangentPx >= MIN_PX;
            let radialLines = [w.person.name];
            let radialPx = fitPx(w.person.name, pxRadial, pxTangential, 1);
            if (radialPx < MIN_PX + 2 && twoLine.length === 2) {
              const twoPx = fitPx(longest(twoLine), pxRadial, pxTangential, 2);
              if (twoPx > radialPx) {
                radialLines = twoLine;
                radialPx = twoPx;
              }
            }
            const canShowRadialSpineLabel = !canShowTangentLabel && radialPx >= MIN_PX;
            const lines = canShowTangentLabel ? nameLines : radialLines;
            const yearsPx = (canShowTangentLabel ? tangentPx : radialPx) * 0.72;
            const yearsLen = (spanYears || "").length * yearsPx * 0.55;
            const showYears = canShowTangentLabel
              ? !!spanYears && pxRadial >= tangentPx * 1.2 * (lines.length + 1) && yearsLen <= pxTangential * 0.9
              : !!spanYears && pxTangential >= radialPx * 1.2 * (lines.length + 1) && yearsLen <= pxRadial * 0.9;

            // Tangent text rotation (aligned to chord of arc, always upright)
            const tangentRot = midA > 92 || midA < -92 ? midA + 180 : midA;
            // Radial text rotation (pointing outward along radius, always upright)
            const radialAngleFromX = midA - 90;
            const radialRot =
              radialAngleFromX > 90 || radialAngleFromX < -90 ? radialAngleFromX + 180 : radialAngleFromX;

            const k = transform.k;
            const nameWorld = (canShowTangentLabel ? tangentPx : radialPx) / k;
            const yearWorld = nameWorld * 0.72;

            return (
              <g
                key={w.ahn}
                className="cursor-pointer"
                onPointerEnter={(e) => setHovered({ person: w.person, clientX: e.clientX, clientY: e.clientY })}
                onPointerMove={(e) => setHovered({ person: w.person, clientX: e.clientX, clientY: e.clientY })}
                onPointerLeave={() => setHovered(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  if (dragRef.current.moved) return;
                  onSelectPerson(w.person.id);
                }}
              >
                <path
                  d={d}
                  fill={isHov || isSel ? w.fillHover : w.fill}
                  stroke={isSel ? "#1D1C1A" : "#FAF9F5"}
                  strokeWidth={isSel ? 2.2 / transform.k : Math.max(0.45, 1.15 / transform.k)}
                />

                {(canShowTangentLabel || canShowRadialSpineLabel) && (
                  <g
                    transform={`translate(${pos.x.toFixed(2)}, ${pos.y.toFixed(2)}) rotate(${(canShowTangentLabel ? tangentRot : radialRot).toFixed(2)})`}
                    pointerEvents="none"
                  >
                    {lines.map((line, i) => (
                      <text
                        key={i}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={w.ink}
                        style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
                        fontSize={nameWorld}
                        y={(i - (lines.length - 1) / 2) * nameWorld * 1.08 - (showYears ? yearWorld * 0.7 : 0)}
                      >
                        {line}
                      </text>
                    ))}
                    {showYears && (
                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={w.ink}
                        fillOpacity={0.68}
                        style={{ fontFamily: "'Inter', system-ui, sans-serif" }}
                        fontSize={yearWorld}
                        y={((lines.length - 1) / 2) * nameWorld * 1.08 + nameWorld * 0.7}
                      >
                        {spanYears}
                      </text>
                    )}
                  </g>
                )}
              </g>
            );
          })}

          {/* Center Proband Medallion */}
          {rootPerson && (
            <g
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                if (dragRef.current.moved) return;
                onSelectPerson(rootPerson.id);
              }}
              onPointerEnter={(e) => setHovered({ person: rootPerson, clientX: e.clientX, clientY: e.clientY })}
              onPointerLeave={() => setHovered(null)}
            >
              <circle
                cx={0}
                cy={0}
                r={62}
                fill="#FAF9F5"
                stroke={selectedId === rootPerson.id ? "#1D1C1A" : "rgba(29,28,26,0.12)"}
                strokeWidth={selectedId === rootPerson.id ? 2.5 / transform.k : 1 / transform.k}
              />
              {rootPortrait ? (
                <image href={rootPortrait} x={-22} y={-34} width={44} height={44} preserveAspectRatio="xMidYMid slice" />
              ) : (
                <g transform="translate(0, -14)">
                  <rect
                    x={-20}
                    y={-20}
                    width={40}
                    height={40}
                    rx={10}
                    fill="#EDEAE2"
                    stroke="rgba(29,28,26,0.1)"
                    strokeWidth={1}
                  />
                  <text
                    x={0}
                    y={2}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="#3B3833"
                    style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
                    fontSize="18"
                  >
                    {initialsOf(rootPerson.name)}
                  </text>
                </g>
              )}
              <text
                x={0}
                y={22}
                textAnchor="middle"
                fill="#1D1C1A"
                style={{ fontFamily: "'Inter', system-ui, sans-serif" }}
                fontWeight="600"
                fontSize="10.5"
              >
                {rootPerson.name}
              </text>
              <text
                x={0}
                y={35}
                textAnchor="middle"
                fill="#7A756C"
                style={{ fontFamily: "'Inter', system-ui, sans-serif" }}
                fontSize="8.5"
              >
                Gen 1
              </text>
            </g>
          )}
        </g>
      </svg>

      {/* Dark Pill Hover Tooltip (matches Tyler Beauchamp cursor pill) */}
      {hovered && !dragRef.current.dragging && (
        <div
          className="pointer-events-none fixed z-30 -translate-x-1/2 -translate-y-[135%] rounded-full bg-[#242320] px-3.5 py-1.5 text-xs font-medium text-[#FAF9F5] shadow-lg"
          style={{ left: hovered.clientX, top: hovered.clientY }}
        >
          <span>{hovered.person.name}</span>
          {!hovered.person.living && formatLifeSpan(hovered.person) && (
            <span className="ml-2 text-[#B8B3A8]">{formatLifeSpan(hovered.person)}</span>
          )}
        </div>
      )}

      {/* Subtle bottom-center branch color legend when zoomed out */}
      {transform.k <= 0.62 && (
        <div className="pointer-events-none absolute bottom-20 left-1/2 hidden -translate-x-1/2 items-center gap-4 rounded-full border border-black/[0.06] bg-white/75 px-4 py-1.5 text-[11px] text-[#5C584F] backdrop-blur-md md:flex">
          {Object.values(BRANCH_PALETTES).map((b) => (
            <span key={b.key} className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full border border-black/10" style={{ backgroundColor: b.fill }} />
              {b.shortLabel}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
