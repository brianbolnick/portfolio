import { Link } from "react-router";
import {
  ahnentafel,
  byId,
  generationOf,
  LINES,
  lineOfSlot,
  STATUS,
  statusKey,
  yearsLabel,
  type LineKey,
} from "./model";

const SPAN = 240; // degrees of the fan
const START = -SPAN / 2;
const RINGS = [70, 66, 66, 64, 62, 96, 92, 88, 84]; // root radius, then one ring width per generation

const rad = (deg: number) => (deg * Math.PI) / 180;
const pt = (cx: number, cy: number, r: number, a: number) => [cx + r * Math.sin(rad(a)), cy - r * Math.cos(rad(a))];

function arcPath(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) {
  const large = a1 - a0 > 180 ? 1 : 0;
  const [x0, y0] = pt(cx, cy, r1, a0);
  const [x1, y1] = pt(cx, cy, r1, a1);
  const [x2, y2] = pt(cx, cy, r0, a1);
  const [x3, y3] = pt(cx, cy, r0, a0);
  return `M${x0},${y0} A${r1},${r1} 0 ${large} 1 ${x1},${y1} L${x2},${y2} A${r0},${r0} 0 ${large} 0 ${x3},${y3} Z`;
}

function fit(text: string, maxChars: number) {
  if (text.length <= maxChars) return text;
  return maxChars <= 2 ? "" : text.slice(0, maxChars - 1) + "…";
}

export function FanChart({
  root,
  depth,
  selected,
  hrefFor,
}: {
  root: string;
  depth: number;
  selected?: string;
  hrefFor: (id: string) => string;
}) {
  const slots = ahnentafel(root, depth);
  const radii: number[] = [RINGS[0]];
  for (let g = 1; g < depth; g++) radii.push(radii[g - 1] + RINGS[g]);
  const R = radii[depth - 1];
  const cx = R + 8;
  const cy = R + 8;
  const height = cy + R * Math.cos(rad(180 - SPAN / 2)) + 20;
  const rootPerson = byId.get(root);

  const cells = [];
  for (let g = 1; g < depth; g++) {
    const count = 2 ** g;
    const w = SPAN / count;
    for (let i = 0; i < count; i++) {
      const n = count + i;
      const childPresent = slots.get(Math.floor(n / 2))?.id;
      if (!childPresent) continue;
      const s = slots.get(n);
      const a0 = START + i * w;
      const a1 = a0 + w;
      const r0 = radii[g - 1];
      const r1 = radii[g];
      const line: LineKey = root === slots.get(1)?.id ? lineOfSlot(n) : "self";
      const L = LINES[line];
      const path = arcPath(cx, cy, r0 + 1, r1 - 1, a0 + 0.25, a1 - 0.25);

      if (!s?.id) {
        cells.push(
          <path key={n} d={path} fill="none" stroke="#CFC8BC" strokeDasharray="3 3" strokeWidth={1}>
            <title>{n % 2 === 0 ? "Father" : "Mother"} not yet found</title>
          </path>,
        );
        continue;
      }
      const p = byId.get(s.id)!;
      const k = statusKey(s.rel);
      const fill = k === "candidate" ? "url(#hatch-doubtful)" : k === "unverified" ? `url(#hatch-${line})` : L.tint;
      const isSel = p.id === selected;

      // Label
      const mid = (a0 + a1) / 2;
      const rm = (r0 + r1) / 2;
      const radial = g >= 5;
      const years = yearsLabel(p);
      let label;
      if (radial) {
        const fs = Math.min(13, Math.max(6, (rad(w) * rm) / 1.5));
        const maxChars = Math.floor((r1 - r0 - 8) / (fs * 0.47));
        if (fs >= 6.5) {
          const flip = mid < 0;
          const rot = flip ? mid + 90 : mid - 90;
          const [tx, ty] = pt(cx, cy, rm, mid);
          label = (
            <text
              transform={`translate(${tx},${ty}) rotate(${rot})`}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={fs}
              fill="#2B2722"
              style={{ pointerEvents: "none" }}
            >
              {fit(p.name, maxChars)}
            </text>
          );
        }
      } else {
        const arcLen = rad(w) * rm;
        const fs = g <= 2 ? 15 : g === 3 ? 13 : 11;
        const maxChars = Math.floor(arcLen / (fs * 0.48));
        const flip = Math.abs(mid) > 90;
        const rot = flip ? mid + 180 : mid;
        const [tx, ty] = pt(cx, cy, rm, mid);
        const parts = p.name.split(" ");
        const first = parts.length > 2 && g >= 3 ? parts[0] : parts.slice(0, -1).join(" ");
        const last = parts[parts.length - 1];
        label = (
          <text
            transform={`translate(${tx},${ty}) rotate(${rot})`}
            textAnchor="middle"
            fontSize={fs}
            fill="#2B2722"
            style={{ pointerEvents: "none" }}
          >
            <tspan x={0} dy={g <= 3 ? -fs * 0.55 : -fs * 0.1}>
              {fit(g <= 3 ? first : p.name, maxChars)}
            </tspan>
            {g <= 3 && (
              <tspan x={0} dy={fs * 1.1}>
                {fit(last, maxChars)}
              </tspan>
            )}
            {years && maxChars > 6 && (
              <tspan x={0} dy={fs * 1.15} fontSize={fs * 0.8} fill="#7A7367" fontFamily="Inter, sans-serif">
                {years}
              </tspan>
            )}
          </text>
        );
      }

      cells.push(
        <Link key={n} to={hrefFor(p.id)} preventScrollReset>
          <path
            d={path}
            fill={fill}
            stroke={isSel ? "#1F1B16" : "#F7F5F0"}
            strokeWidth={isSel ? 2.5 : 1.25}
            opacity={k === "candidate" ? 0.6 : 1}
            className="cursor-pointer transition-[filter] hover:brightness-95"
          >
            <title>{`${p.name}${years ? ` (${years})` : ""}\nLink to child: ${STATUS[k].label}`}</title>
          </path>
          {label}
        </Link>,
      );
    }
  }

  return (
    <svg width={2 * cx} height={height} viewBox={`0 0 ${2 * cx} ${height}`} role="img" aria-label="Fan chart of ancestors" style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}>
      <defs>
        {(Object.keys(LINES) as LineKey[]).map((k) => (
          <pattern key={k} id={`hatch-${k}`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="7" height="7" fill="#F7F5F0" />
            <rect width="3" height="7" fill={LINES[k].tint} />
          </pattern>
        ))}
        <pattern id="hatch-doubtful" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="#F7F5F0" />
          <rect width="1.5" height="6" fill="#CFC8BC" />
        </pattern>
      </defs>
      {cells}
      <Link to={hrefFor(root)} preventScrollReset>
        <circle cx={cx} cy={cy} r={radii[0] - 6} fill="#FBFAF6" stroke={selected === root ? "#1F1B16" : "#DDD7CC"} strokeWidth={selected === root ? 2 : 1} />
        <text x={cx} y={cy - 2} textAnchor="middle" fontSize={22} fill="#2B2722">
          {fit(rootPerson?.name.split(" ")[0] ?? "", 12)}
        </text>
        <text x={cx} y={cy + 16} textAnchor="middle" fontSize={11} fill="#7A7367" fontFamily="Inter, sans-serif">
          {fit(rootPerson?.name.split(" ").slice(-1)[0] ?? "", 14)}
        </text>
      </Link>
    </svg>
  );
}

export const fanGenerationOf = generationOf;
