import { Link } from "react-router";
import { ahnentafel, byId, isSolid, LINES, lineOfPerson, ROOT, STATUS, statusKey, yearsLabel, type LineKey } from "./model";

const COL_W = 240;
const CARD_W = 208;
const CARD_H = 52;
const LEAF_H = 62;

export function Pedigree({ root, depth, selected, hrefFor }: { root: string; depth: number; selected?: string; hrefFor: (id: string) => string }) {
  const slots = ahnentafel(root, depth);
  let G = depth;
  while (G > 1 && ![...slots.keys()].some((n) => n >= 2 ** (G - 1) && n < 2 ** G)) G--;
  const leaves = 2 ** (G - 1);
  const height = leaves * LEAF_H;
  const width = (G - 1) * COL_W + CARD_W + 8;
  const cy = (n: number) => {
    const g = Math.floor(Math.log2(n));
    return ((n - 2 ** g + 0.5) * height) / 2 ** g;
  };
  const fromRoot = root === ROOT;
  const cells = [];
  for (let n = 1; n < 2 ** G; n++) {
    const g = Math.floor(Math.log2(n));
    if (n > 1 && !slots.get(Math.floor(n / 2))?.id) continue;
    const s = slots.get(n);
    const top = cy(n) - CARD_H / 2;
    const left = g * COL_W;
    const line: LineKey = fromRoot && n >= 4 ? (lineOfPerson.get(s?.id ?? "") ?? "self") : "self";
    const L = LINES[line];
    if (n > 1) {
      const x1 = (g - 1) * COL_W + CARD_W;
      const y1 = cy(Math.floor(n / 2));
      const mid = x1 + (left - x1) / 2;
      const k = s?.id ? statusKey(s.rel) : "candidate";
      cells.push(
        <path
          key={`l${n}`}
          d={`M${x1},${y1} H${mid} V${cy(n)} H${left}`}
          fill="none"
          stroke={s?.id ? L.color : "#C9C2B6"}
          strokeOpacity={s?.id && isSolid(k) ? 0.8 : 0.45}
          strokeWidth={s?.id ? 1.5 : 1}
          strokeDasharray={!s?.id || !isSolid(k) ? "4 3" : undefined}
        />,
      );
    }
    if (!s?.id) {
      cells.push(
        <foreignObject key={n} x={left} y={top} width={CARD_W} height={CARD_H}>
          <div className="flex h-full items-center rounded-lg border border-dashed border-[#CFC8BC] px-3 text-xs text-[#9A9387]">
            {n % 2 === 0 ? "Father" : "Mother"} not yet found
          </div>
        </foreignObject>,
      );
      continue;
    }
    const p = byId.get(s.id)!;
    const k = n === 1 ? "documented" : statusKey(s.rel);
    const bg =
      k === "candidate"
        ? "repeating-linear-gradient(45deg,#E9E5DD 0 1.5px,#FBFAF6 1.5px 6px)"
        : k === "unverified"
          ? `repeating-linear-gradient(45deg,${L.tint} 0 4px,#FBFAF6 4px 8px)`
          : L.tint;
    cells.push(
      <foreignObject key={n} x={left} y={top} width={CARD_W} height={CARD_H}>
        <Link
          to={hrefFor(p.id)}
          preventScrollReset
          title={n > 1 ? `Link to child: ${STATUS[k].label}` : undefined}
          className={`flex h-full flex-col justify-center overflow-hidden rounded-lg border px-3 leading-tight hover:brightness-[0.97] ${
            p.id === selected ? "border-[#1F1B16] ring-1 ring-[#1F1B16]" : "border-black/10"
          }`}
          style={{ background: bg, opacity: k === "candidate" ? 0.7 : 1 }}
        >
          <span className="truncate font-['Instrument_Serif'] text-[18px] leading-[1.1]">{p.name}</span>
          <span className="text-[11px] text-[#6F685D]">{yearsLabel(p) || " "}</span>
        </Link>
      </foreignObject>,
    );
  }
  return (
    <svg width={width} height={height} role="img" aria-label="Pedigree chart">
      {cells}
    </svg>
  );
}
