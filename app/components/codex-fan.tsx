import { useRef, useState, useEffect, type PointerEvent } from "react";
import { Link } from "react-router";
import { branches, paths, people } from "../data/codex-family";

const inks = ["#bbd6e6", "#e9d4a8", "#b6d8c0", "#d8cdea"];
const point = (r: number, a: number) => [r * Math.cos(a), r * Math.sin(a)];
function wedge(r: number, R: number, a: number, b: number) {
  return [
    "M",
    ...point(r, a),
    "L",
    ...point(R, a),
    "A",
    R,
    R,
    0,
    0,
    1,
    ...point(R, b),
    "L",
    ...point(r, b),
    "A",
    r,
    r,
    0,
    0,
    0,
    ...point(r, a),
    "Z",
  ].join(" ");
}
const geometry = new Map<
  string,
  { a: number; b: number; r: number; tone: number; candidate: boolean }
>();
function weight(id: string): number {
  return Math.max(
    1,
    people[id].parents.reduce((s, p) => s + weight(p.id), 0),
  );
}
const band = 143,
  hub = 82;
function grow(
  id: string,
  a: number,
  b: number,
  r: number,
  tone: number,
  candidate = false,
) {
  geometry.set(id, { a, b, r, tone, candidate });
  let start = a;
  for (const p of people[id].parents) {
    const share = weight(p.id) / weight(id);
    const end =
      start +
      (b - a) *
        (people[id].parents.length === 2
          ? Math.min(0.84, Math.max(0.16, share))
          : share);
    grow(p.id, start, end, r + band, tone, p.candidate);
    start = end;
  }
}
const stops = [-155, -95, -35, 100, 205];
Array.from(branches.keys()).forEach((key, i) =>
  grow(key, (stops[i] * Math.PI) / 180, (stops[i + 1] * Math.PI) / 180, hub, i),
);

const extent = Math.max(...Array.from(geometry.values(), (g) => g.r + band));
const origin = { x: 0, y: 0, z: 1 };
export default function Fan({ focus }: { focus: string }) {
  const stage = useRef<HTMLDivElement>(null);
  const [view, set] = useState(origin);
  const drag = useRef<{
    x: number;
    y: number;
    start: typeof view;
    active: boolean;
  } | null>(null);
  const [over, hover] = useState("");
  const trail = paths.get(over || focus) || [];
  function zoom(factor: number, cx = 0, cy = 0) {
    set((v) => {
      const z = Math.max(0.09, Math.min(4, v.z * factor));
      return {
        x: cx + ((v.x - cx) * z) / v.z,
        y: cy + ((v.y - cy) * z) / v.z,
        z,
      };
    });
  }
  useEffect(() => {
    const el = stage.current!;
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      const box = el.getBoundingClientRect();
      zoom(
        Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * 0.0025),
        e.clientX - box.left - box.width / 2,
        e.clientY - box.top - box.height / 2,
      );
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);
  useEffect(() => {
    const item = geometry.get(focus);
    if (!item) return;
    const [x, y] = point(item.r + band / 2, (item.a + item.b) / 2);
    const stageWidth = stage.current!.clientWidth;
    const narrow = stageWidth < 740;
    set((v) => {
      const z = Math.max(v.z, 1);
      return {
        z,
        x: -x * z - (narrow ? 0 : 190),
        y: -y * z - (narrow ? stage.current!.clientHeight * 0.24 : 0),
      };
    });
  }, [focus]);
  function move(e: PointerEvent<HTMLDivElement>) {
    const p = drag.current;
    if (!p || !e.buttons) return;
    const x = e.clientX - p.x,
      y = e.clientY - p.y;
    if (!p.active && Math.hypot(x, y) < 5) return;
    p.active = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    set({ ...p.start, x: p.start.x + x, y: p.start.y + y });
  }
  function fit() {
    const stageBox = stage.current!.getBoundingClientRect();
    set({
      x: 0,
      y: 0,
      z: Math.min(stageBox.width - 16, stageBox.height - 130) / (extent * 2),
    });
  }
  return (
    <>
      <div
        ref={stage}
        className="fanStage"
        onPointerDown={(e) => {
          drag.current = {
            x: e.clientX,
            y: e.clientY,
            start: view,
            active: false,
          };
        }}
        onPointerMove={move}
        onClickCapture={(e) => {
          if (drag.current?.active && e.detail) e.preventDefault();
          drag.current = null;
        }}
        onPointerCancel={() => (drag.current = null)}
      >
        <svg
          className="fanField"
          width="100%"
          height="100%"
          aria-label="Family fan, generations extend out from the center"
        >
          <g
            style={{
              transform:
                "translate(50%,50%) translate(" +
                view.x +
                "px," +
                view.y +
                "px) scale(" +
                view.z +
                ")",
            }}
          >
            {Array.from(geometry, ([key, { a, b, r, tone, candidate }]) => {
              const name = people[key].name;
              const angle = (a + b) / 2;
              const [x, y] = point(r + band / 2, angle);
              const active = trail.includes(key);
              const size = Math.min(
                r === hub ? 20 : 16,
                Math.max(9, ((r + 40) * (b - a)) / 2.7),
              );
              const date =
                (r + 35) * (b - a) > 72
                  ? people[key].dates.replace("Possibly ", "≈ ")
                  : "";
              const label =
                key === "pileri"
                  ? "Pileri & La Rosa"
                  : name.replace(/ \(.*\)/, "");
              const words = label.split(" ");
              const lines =
                words.length > 1 && label.length > 12
                  ? [words.slice(0, -1).join(" "), words.at(-1)!]
                  : [label];
              return (
                <Link
                  key={key}
                  to={"?focus=" + key}
                  preventScrollReset
                  aria-label={name + (candidate ? ", candidate" : "")}
                  onMouseEnter={() => hover(key)}
                  onMouseLeave={() => hover("")}
                  onFocus={(e) => {
                    if (e.currentTarget.matches(":focus-visible"))
                      set({ x: -x, y: -y, z: 1 });
                  }}
                >
                  <title>
                    {[name, people[key].dates, candidate ? "(candidate)" : ""]
                      .filter(Boolean)
                      .join(" ")}
                  </title>
                  <path
                    d={wedge(r, r + band, a, b)}
                    fill={active ? "#254843" : inks[tone]}
                    fillOpacity={
                      active ? 1 : Math.max(0.36, 1 - (r - hub) / 2400)
                    }
                    stroke="#fbfbf8"
                    strokeWidth="1.5"
                  />
                  {candidate && (
                    <path
                      d={[
                        "M",
                        ...point(r + 4, a),
                        "A",
                        r + 4,
                        r + 4,
                        0,
                        0,
                        1,
                        ...point(r + 4, b),
                      ].join(" ")}
                      stroke={active ? "white" : "#667571"}
                      strokeDasharray="3 3"
                      fill="none"
                    />
                  )}
                  <g
                    transform={
                      "translate(" +
                      x +
                      " " +
                      y +
                      ") rotate(" +
                      (Math.cos(angle) < 0
                        ? (angle * 180) / Math.PI + 180
                        : (angle * 180) / Math.PI) +
                      ")"
                    }
                    fill={active ? "white" : "#193532"}
                    textAnchor="middle"
                    pointerEvents="none"
                  >
                    {lines.map((line, i) => (
                      <text
                        key={i}
                        y={
                          (i - (lines.length - 1) / 2) * size * 1.05 +
                          size * 0.32 -
                          (date ? 8 : 0)
                        }
                        fontSize={Math.min(size, 215 / line.length)}
                      >
                        {line}
                      </text>
                    ))}
                    {date && (
                      <text
                        y={lines.length * size * 0.52 + 7}
                        fontSize={11}
                        fontFamily="Inter,sans-serif"
                        opacity={0.85}
                      >
                        {date}
                      </text>
                    )}
                  </g>
                </Link>
              );
            })}
            <circle r={hub - 1} fill="#fffdf6" />
            <g textAnchor="middle" fill="#193532">
              <text y="-4" fontSize="28" fontStyle="italic">
                Family
              </text>
              <text y="23" fontSize="28">
                papers
              </text>
            </g>
          </g>
        </svg>
      </div>
      <div className="zoomDock">
        <button onClick={fit}>Fit all</button>
        <button aria-label="Zoom out" onClick={() => zoom(0.78)}>
          −
        </button>
        <button aria-label="Reset zoom and center" onClick={() => set(origin)}>
          {Math.round(view.z * 100)}%
        </button>
        <button aria-label="Zoom in" onClick={() => zoom(1 / 0.78)}>
          +
        </button>
      </div>
      <div className="fanLegend">Dashed edges mark candidates</div>
    </>
  );
}
