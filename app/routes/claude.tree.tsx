import { Link, useSearchParams } from "react-router";
import { FanChart } from "~/components/family/FanChart";
import { Lifespans } from "~/components/family/Lifespans";
import { MigrationMap } from "~/components/family/MigrationMap";
import {
  ahnentafel,
  byId,
  childrenOf,
  EXPORTED,
  isSolid,
  LINES,
  lineOfPerson,
  parentsOf,
  people,
  ROOT,
  ROOT_SLOTS,
  sourceById,
  spousesOf,
  STATUS,
  statusKey,
  yearsLabel,
  type LineKey,
  type Person,
  type Rel,
  type StatusKey,
} from "~/components/family/model";

const VIEWS = [
  { key: "fan", label: "Fan" },
  { key: "tree", label: "Tree" },
  { key: "lifespans", label: "Lifespans" },
  { key: "map", label: "Map" },
] as const;
type View = (typeof VIEWS)[number]["key"];

const INK = "#2B2722";
const MUTED = "#6B6358";

export default function ClaudeTree() {
  const [params] = useSearchParams();
  const view = (VIEWS.find((v) => v.key === params.get("view"))?.key ?? "fan") as View;
  const selected = byId.get(params.get("p") ?? "") ?? byId.get(ROOT)!;
  const chartRoot = byId.get(params.get("root") ?? "")?.id ?? ROOT;
  const depth = Math.min(9, Math.max(4, Number(params.get("g")) || (view === "fan" ? 7 : 5)));
  const href = (over: Record<string, string>) => {
    const q = new URLSearchParams(params);
    for (const [k, v] of Object.entries(over)) q.set(k, v);
    return `?${q.toString()}`;
  };
  const hrefFor = (id: string) => href({ p: id });

  const ancestors = [...ROOT_SLOTS.values()].filter((s) => s.n > 1 && s.id);
  const proven = ancestors.filter((s) => isSolid(statusKey(s.rel))).length;
  const deepest = Math.max(...ancestors.map((s) => Math.floor(Math.log2(s.n))));

  return (
    <div className="min-h-screen w-full bg-[#F5F0E6] font-display" style={{ color: INK }}>
      <meta name="robots" content="noindex, nofollow" />
      <title>Bolnick family tree (work in progress)</title>

      <main className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6">
        <header className="flex flex-wrap items-end justify-between gap-6 border-b border-[#D9D0C0] pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: MUTED }}>
              Work in progress · updated {EXPORTED}
            </p>
            <h1 className="mt-1 font-hero text-5xl leading-none sm:text-6xl">The Bolnick family tree</h1>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed" style={{ color: MUTED }}>
              Every parent link is being checked against original records: births, marriages, deaths, censuses and
              passenger lists. Striped boxes are links we haven't proven yet. Living relatives are shown by name only.
            </p>
          </div>
          <dl className="flex gap-8 text-right">
            <Stat label="Ancestors found" value={ancestors.length} />
            <Stat label="Links backed by records" value={proven} />
            <Stat label="Generations" value={deepest + 1} />
          </dl>
        </header>

        <nav className="mt-6 flex flex-wrap items-center gap-2">
          {VIEWS.map((v) => (
            <Link
              key={v.key}
              to={href({ view: v.key })}
              preventScrollReset
              className={`rounded-full border px-4 py-1.5 text-sm font-medium ${
                v.key === view ? "border-[#2B2722] bg-[#2B2722] text-[#F5F0E6]" : "border-[#CFC6B6] hover:border-[#2B2722]"
              }`}
            >
              {v.label}
            </Link>
          ))}
          {(view === "fan" || view === "tree") && (
            <span className="ml-3 flex items-center gap-2 text-sm" style={{ color: MUTED }}>
              Generations
              {[4, 5, 6, 7, 8, 9].map((n) => (
                <Link key={n} to={href({ g: String(n) })} preventScrollReset className={n === depth ? "font-bold text-[#2B2722]" : "hover:text-[#2B2722]"}>
                  {n}
                </Link>
              ))}
            </span>
          )}
          {chartRoot !== ROOT && (view === "fan" || view === "tree") && (
            <Link to={href({ root: ROOT, p: ROOT })} preventScrollReset className="ml-3 text-sm underline">
              Back to {byId.get(ROOT)?.name.split(" ")[0]}
            </Link>
          )}
        </nav>

        <Legend />

        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <section className="min-w-0">
            {view === "fan" && <FanChart root={chartRoot} depth={depth} selected={selected.id} hrefFor={hrefFor} />}
            {view === "tree" && <Pedigree root={chartRoot} depth={depth} selected={selected.id} hrefFor={hrefFor} />}
            {view === "lifespans" && <Lifespans selected={selected.id} hrefFor={hrefFor} />}
            {view === "map" && <MigrationMap selected={selected.id} hrefFor={hrefFor} />}
          </section>
          <aside className="lg:sticky lg:top-6 lg:self-start">
            <PersonPanel
              p={selected}
              hrefFor={hrefFor}
              centerHref={selected.id !== chartRoot && !selected.living ? href({ root: selected.id, p: selected.id }) : undefined}
            />
          </aside>
        </div>

        <Everyone selected={selected.id} hrefFor={hrefFor} />
      </main>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <dd className="font-hero text-4xl leading-none">{value}</dd>
      <dt className="mt-1 text-xs uppercase tracking-wide" style={{ color: MUTED }}>
        {label}
      </dt>
    </div>
  );
}

function Swatch({ status, line = "pileri" }: { status: StatusKey; line?: LineKey }) {
  const L = LINES[line];
  const style =
    status === "candidate"
      ? { background: "repeating-linear-gradient(45deg,#CFC8BC 0 1.5px,#FBF8F2 1.5px 5px)", borderColor: "#B9B0A2" }
      : status === "unverified"
        ? { background: `repeating-linear-gradient(45deg,${L.tint} 0 3px,#FBF8F2 3px 6px)`, borderColor: L.color }
        : { background: L.tint, borderColor: L.color };
  return <span className="inline-block h-3.5 w-5 rounded-sm border" style={style} />;
}

function Legend() {
  return (
    <div className="mt-5 flex flex-wrap gap-x-8 gap-y-3 text-sm">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {(["bolnick", "stone", "pfriender", "pileri"] as LineKey[]).map((k) => (
          <span key={k} className="flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-full" style={{ background: LINES[k].color }} />
            {LINES[k].label}
          </span>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2" style={{ color: MUTED }}>
        <span className="flex items-center gap-1.5" title={STATUS.documented.help}>
          <Swatch status="documented" /> Backed by records or confirmed by family
        </span>
        <span className="flex items-center gap-1.5" title={STATUS.unverified.help}>
          <Swatch status="unverified" /> Not yet checked
        </span>
        <span className="flex items-center gap-1.5" title={STATUS.candidate.help}>
          <Swatch status="candidate" /> Doubtful
        </span>
      </div>
    </div>
  );
}

// ---------- Tree (horizontal pedigree) ----------
const COL_W = 220;
const CARD_W = 196;
const CARD_H = 48;
const LEAF_H = 56;

function Pedigree({ root, depth, selected, hrefFor }: { root: string; depth: number; selected: string; hrefFor: (id: string) => string }) {
  const slots = ahnentafel(root, depth);
  let G = depth;
  while (G > 1 && ![...slots.keys()].some((n) => n >= 2 ** (G - 1) && n < 2 ** G)) G--;
  const leaves = 2 ** (G - 1);
  const height = leaves * LEAF_H;
  const width = (G - 1) * COL_W + CARD_W + 8;
  const cy = (n: number) => {
    const g = Math.floor(Math.log2(n));
    const i = n - 2 ** g;
    return ((i + 0.5) * height) / 2 ** g;
  };
  const fromRoot = root === ROOT;
  const cells = [];
  for (let n = 1; n < 2 ** G; n++) {
    const g = Math.floor(Math.log2(n));
    if (n > 1 && !slots.get(Math.floor(n / 2))?.id) continue;
    const s = slots.get(n);
    const top = cy(n) - CARD_H / 2;
    const left = g * COL_W;
    const line: LineKey = fromRoot ? (n < 4 ? "self" : (lineOfPerson.get(s?.id ?? "") ?? "self")) : "self";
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
          stroke={s?.id ? LINES[line].color : "#B9B0A2"}
          strokeOpacity={s?.id && isSolid(k) ? 0.9 : 0.5}
          strokeWidth={s?.id ? 1.75 : 1}
          strokeDasharray={!s?.id || !isSolid(k) ? "4 3" : undefined}
        />,
      );
    }
    if (!s?.id) {
      cells.push(
        <foreignObject key={n} x={left} y={top} width={CARD_W} height={CARD_H}>
          <div className="flex h-full items-center rounded border border-dashed border-[#B9B0A2] px-2 text-xs" style={{ color: "#9A9083" }}>
            {n % 2 === 0 ? "Father" : "Mother"} not yet found
          </div>
        </foreignObject>,
      );
      continue;
    }
    const p = byId.get(s.id)!;
    const k = n === 1 ? "documented" : statusKey(s.rel);
    const L = LINES[line];
    const bg =
      k === "candidate"
        ? "repeating-linear-gradient(45deg,#E5E0D6 0 1.5px,#FBF8F2 1.5px 6px)"
        : k === "unverified"
          ? `repeating-linear-gradient(45deg,${L.tint} 0 4px,#FBF8F2 4px 8px)`
          : "#FBF8F2";
    cells.push(
      <foreignObject key={n} x={left} y={top} width={CARD_W} height={CARD_H}>
        <Link
          to={hrefFor(p.id)}
          preventScrollReset
          title={n > 1 ? `Link to child: ${STATUS[k].label}` : undefined}
          className={`flex h-full flex-col justify-center overflow-hidden rounded px-2.5 leading-tight shadow-[0_1px_0_rgba(0,0,0,0.06)] hover:brightness-95 ${
            p.id === selected ? "ring-2 ring-[#2B2722]" : ""
          }`}
          style={{ background: bg, border: `1px solid ${L.color}55`, borderLeft: `4px solid ${L.color}`, opacity: k === "candidate" ? 0.65 : 1 }}
        >
          <span className="truncate text-[13px] font-semibold">{p.name}</span>
          <span className="text-[11px]" style={{ color: MUTED }}>
            {yearsLabel(p) || " "}
          </span>
        </Link>
      </foreignObject>,
    );
  }
  return (
    <div className="overflow-x-auto">
      <svg width={width} height={height} role="img" aria-label="Pedigree chart">
        {cells}
      </svg>
    </div>
  );
}

// ---------- Person panel ----------
function isPublicRecordUrl(url?: string) {
  return !!url && !url.includes("/search") && /nyc\.gov|familysearch\.org\/ark|antenati|findagrave|jewishgen/.test(url);
}

function PersonPanel({ p, hrefFor, centerHref }: { p: Person; hrefFor: (id: string) => string; centerHref?: string }) {
  const line = LINES[lineOfPerson.get(p.id) ?? "self"];
  const srcIds = Array.from(new Set([...(p.sources ?? []), ...(p.events ?? []).map((e) => e.source).filter(Boolean)])) as string[];
  const srcs = srcIds.map((id) => sourceById.get(id)).filter((s) => s && s.id !== "S001");

  return (
    <div className="rounded-xl border border-[#D9D0C0] bg-[#FBF8F2] p-5" style={{ borderTop: `5px solid ${line.color}` }}>
      {line.label && (
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: line.color }}>
          {line.label} line
        </p>
      )}
      <h2 className="mt-1 font-hero text-3xl leading-tight">{p.name}</h2>
      <div className="text-sm" style={{ color: MUTED }}>
        {yearsLabel(p)}
      </div>
      {centerHref && (
        <Link to={centerHref} preventScrollReset className="mt-1 inline-block text-sm underline">
          Show {p.name.split(" ")[0]}'s ancestors
        </Link>
      )}
      {p.living && <p className="mt-3 text-sm" style={{ color: MUTED }}>Living. Details are kept private.</p>}
      {p.aliases && p.aliases.length > 0 && (
        <p className="mt-2 text-sm" style={{ color: MUTED }}>
          Also recorded as {p.aliases.join(", ")}
        </p>
      )}
      {p.summary && <p className="mt-3 text-[14px] leading-relaxed">{p.summary}</p>}

      <Rels title="Parents" rels={parentsOf.get(p.id) ?? []} other={(r) => r.parent} hrefFor={hrefFor} />
      <Rels title="Spouses" rels={spousesOf.get(p.id) ?? []} other={(r) => (r.person1 === p.id ? r.person2 : r.person1)} hrefFor={hrefFor} />
      <Rels title="Children" rels={childrenOf.get(p.id) ?? []} other={(r) => r.child} hrefFor={hrefFor} />

      {p.events && p.events.length > 0 && (
        <PanelSection title="Life events">
          <ol className="space-y-1.5 text-[13px]">
            {p.events.map((e, i) => (
              <li key={i} className="grid grid-cols-[88px_1fr] gap-2">
                <span style={{ color: MUTED }}>{e.date || "—"}</span>
                <span>
                  <span className="font-medium capitalize">{e.type}</span>
                  {e.place && <span style={{ color: MUTED }}> · {e.place}</span>}
                </span>
              </li>
            ))}
          </ol>
        </PanelSection>
      )}

      {srcs.length > 0 && (
        <PanelSection title="Records">
          <ul className="space-y-3 text-[13px]">
            {srcs.map((s) => (
              <li key={s!.id}>
                <div className="font-medium">
                  {isPublicRecordUrl(s!.url) ? (
                    <a href={s!.url} target="_blank" rel="noreferrer" className="underline decoration-[#CFC6B6] underline-offset-2 hover:decoration-[#2B2722]">
                      {s!.title}
                    </a>
                  ) : (
                    s!.title
                  )}
                </div>
                {s!.review && <div className="mt-0.5" style={{ color: MUTED }}>{s!.review}</div>}
              </li>
            ))}
          </ul>
        </PanelSection>
      )}
    </div>
  );
}

function PanelSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-5 border-t border-[#E4DCCD] pt-3">
      <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: MUTED }}>
        {title}
      </h3>
      {children}
    </div>
  );
}

function Rels({ title, rels, other, hrefFor }: { title: string; rels: Rel[]; other: (r: Rel) => string | undefined; hrefFor: (id: string) => string }) {
  if (!rels.length) return null;
  return (
    <PanelSection title={title}>
      <ul className="space-y-2 text-[14px]">
        {rels.map((r, i) => {
          const o = byId.get(other(r) ?? "");
          const k = statusKey(r);
          return (
            <li key={i}>
              <div className="flex items-center gap-2">
                <Swatch status={k} line={lineOfPerson.get(o?.id ?? "") ?? "self"} />
                {o ? (
                  <Link to={hrefFor(o.id)} preventScrollReset className="underline decoration-[#CFC6B6] underline-offset-2 hover:decoration-[#2B2722]">
                    {o.name}
                  </Link>
                ) : (
                  "Unknown"
                )}
                <span className="text-xs" style={{ color: MUTED }}>
                  {yearsLabel(o)}
                </span>
              </div>
              <div className="ml-7 text-xs" style={{ color: MUTED }}>
                {STATUS[k].label}
                {r.note ? ` · ${r.note}` : ""}
              </div>
            </li>
          );
        })}
      </ul>
    </PanelSection>
  );
}

// ---------- Everyone ----------
function Everyone({ selected, hrefFor }: { selected: string; hrefFor: (id: string) => string }) {
  const groups = new Map<LineKey, Person[]>();
  for (const p of people) {
    const k = lineOfPerson.get(p.id) ?? "self";
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(p);
  }
  const order: LineKey[] = ["bolnick", "stone", "pfriender", "pileri", "self"];
  return (
    <section className="mt-16 border-t border-[#D9D0C0] pt-8">
      <h2 className="font-hero text-3xl">Everyone in the tree</h2>
      <div className="mt-4 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {order
          .filter((k) => groups.get(k)?.length)
          .map((k) => (
            <div key={k}>
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: LINES[k].color }}>
                {LINES[k].label || "Other"}
              </h3>
              <ul className="mt-2 space-y-1 text-[14px]">
                {groups
                  .get(k)!
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((p) => (
                    <li key={p.id}>
                      <Link to={hrefFor(p.id)} className={`hover:underline ${p.id === selected ? "font-semibold" : ""}`}>
                        {p.name}
                      </Link>{" "}
                      <span className="text-xs" style={{ color: MUTED }}>
                        {yearsLabel(p)}
                      </span>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
      </div>
    </section>
  );
}
