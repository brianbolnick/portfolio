import { Link } from "react-router";
import { byId, eventYear, generationOf, LINES, lifeYears, lineOfSlot, ROOT_SLOTS, type LineKey } from "./model";

const Y0 = 1690;
const Y1 = 2030;
const ROW = 22;
const LEFT = 190;
const WIDTH = 1000;

const x = (y: number) => LEFT + ((Math.max(Y0, y) - Y0) / (Y1 - Y0)) * (WIDTH - LEFT - 20);

type Row = { id: string; n: number; line: LineKey; birth?: number; death?: number; last?: number; arrival?: number };

export function Lifespans({ selected, hrefFor }: { selected?: string; hrefFor: (id: string) => string }) {
  const rows: Row[] = [];
  for (const [n, s] of ROOT_SLOTS) {
    if (n === 1 || !s.id) continue;
    const p = byId.get(s.id)!;
    if (p.living) continue;
    const { birth, death } = lifeYears(p);
    const years = (p.events ?? []).map(eventYear).filter((y): y is number => !!y);
    if (!birth && !death && !years.length) continue;
    const arrival = (p.events ?? []).find((e) => e.type === "immigration" || e.type === "arrival" || e.type === "emigration");
    rows.push({
      id: s.id,
      n,
      line: lineOfSlot(n),
      birth: birth ?? Math.min(...years),
      death,
      last: Math.max(...years),
      arrival: arrival ? eventYear(arrival) : undefined,
    });
  }
  const order: LineKey[] = ["bolnick", "stone", "pfriender", "pileri", "self"];
  rows.sort((a, b) => order.indexOf(a.line) - order.indexOf(b.line) || (a.birth ?? 0) - (b.birth ?? 0));

  const headerBefore: number[] = [];
  let h = 0;
  rows.forEach((r, i) => {
    if (i === 0 || rows[i - 1].line !== r.line) h++;
    headerBefore.push(h);
  });
  const height = (rows.length + h) * ROW + 60;
  const decades = [];
  for (let y = 1700; y <= 2025; y += 25) decades.push(y);

  let prevLine: LineKey | undefined;
  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${WIDTH} ${height}`} className="h-auto w-full min-w-[760px]" role="img" aria-label="Lifespans of ancestors" style={{ fontFamily: "Inter, sans-serif" }}>
        {decades.map((y) => (
          <g key={y}>
            <line x1={x(y)} x2={x(y)} y1={24} y2={height - 10} stroke="#E3DFD7" />
            <text x={x(y)} y={16} textAnchor="middle" fontSize={11} fill="#7A7164">
              {y}
            </text>
          </g>
        ))}
        {rows.map((r, i) => {
          const y = 34 + (i + headerBefore[i]) * ROW;
          const L = LINES[r.line];
          const p = byId.get(r.id)!;
          const end = r.death ?? Math.min((r.last ?? r.birth!) + 5, 2025);
          const header = r.line !== prevLine;
          prevLine = r.line;
          const gen = generationOf(r.n);
          return (
            <Link key={r.id} to={hrefFor(r.id)} preventScrollReset>
              {header && (
                <g>
                  <line x1={0} x2={WIDTH} y1={y - ROW + 2} y2={y - ROW + 2} stroke="#DDD8CF" />
                  <text x={0} y={y - 4} fontSize={18} fill="#24211D" style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}>
                    {L.label}
                  </text>
                </g>
              )}
              <rect x={0} y={y - 2} width={WIDTH} height={ROW} fill={selected === r.id ? "#E9E5DD" : "transparent"} className="hover:fill-[#ECE9E2]" />
              <text x={LEFT - 10} y={y + 13} textAnchor="end" fontSize={15} fill="#2B2722" style={{ fontFamily: "'Instrument Serif', Georgia, serif" }} fontWeight={selected === r.id ? 700 : 400}>
                {p.name.length > 26 ? p.name.slice(0, 25) + "…" : p.name}
              </text>
              <line x1={x(r.birth!)} x2={x(end)} y1={y + 8} y2={y + 8} stroke={L.color} strokeWidth={8} strokeLinecap="round" opacity={r.death ? 0.9 : 0.45} strokeDasharray={r.death ? undefined : "2 5"} />
              {r.arrival && <circle cx={x(r.arrival)} cy={y + 8} r={5} fill="#F4F2ED" stroke="#2B2722" strokeWidth={1.5}><title>Arrived {r.arrival}</title></circle>}
              <title>{`${p.name}: ${r.birth ?? "?"}–${r.death ?? "?"}${r.arrival ? `, arrived ${r.arrival}` : ""}`}</title>
            </Link>
          );
        })}
      </svg>
      <p className="mt-3 text-[13px] text-[#7A7367]">
        Solid bars run from birth to death. Dotted bars mean the death year isn't found yet. Open circles mark arrival in America.
      </p>
    </div>
  );
}
