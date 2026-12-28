import { Link, useSearchParams } from "react-router";
import data from "~/data/family-tree.json";

type Event = { type: string; date?: string; place?: string; status?: string; source?: string };
type Person = {
  id: string;
  name: string;
  living?: boolean;
  aliases?: string[];
  sex?: string;
  summary?: string;
  events?: Event[];
  sources?: string[];
};
type Rel = {
  type: string;
  parent?: string;
  child?: string;
  person1?: string;
  person2?: string;
  status?: string;
  basis?: string;
  note?: string;
};
type Source = { id: string; title?: string; type?: string; source_grade?: string; url?: string; review?: string };

const people = data.people as Person[];
const rels = data.relationships as Rel[];
const sources = data.sources as Source[];
const byId = new Map(people.map((p) => [p.id, p]));
const sourceById = new Map(sources.map((s) => [s.id, s]));

const parentsOf = new Map<string, Rel[]>();
const childrenOf = new Map<string, Rel[]>();
const spousesOf = new Map<string, Rel[]>();
const push = (m: Map<string, Rel[]>, k: string | undefined, r: Rel) => {
  if (!k) return;
  if (!m.has(k)) m.set(k, []);
  m.get(k)!.push(r);
};
for (const r of rels) {
  if (r.type === "parent") {
    push(parentsOf, r.child, r);
    push(childrenOf, r.parent, r);
  } else {
    push(spousesOf, r.person1, r);
    push(spousesOf, r.person2, r);
  }
}

const STATUS: Record<string, { label: string; cls: string; help: string }> = {
  documented: {
    label: "Documented",
    cls: "bg-emerald-100 text-emerald-900 border-emerald-300",
    help: "An original record we read names this relationship.",
  },
  strongly_supported: {
    label: "Strongly supported",
    cls: "bg-sky-100 text-sky-900 border-sky-300",
    help: "Several records agree, but no single record proves it outright.",
  },
  likely: {
    label: "Likely",
    cls: "bg-amber-50 text-amber-900 border-amber-300",
    help: "Supported by indexes or indirect records; original not yet read.",
  },
  unverified: {
    label: "Unverified",
    cls: "bg-orange-50 text-orange-900 border-orange-300",
    help: "Comes from the old family tree or another person's tree. Not yet checked against records.",
  },
  candidate: {
    label: "Doubtful",
    cls: "bg-zinc-100 text-zinc-600 border-zinc-300 line-through",
    help: "A lead only, or found to be wrong. Kept so it is not re-added by mistake.",
  },
};

function statusKey(r?: Rel) {
  if (!r?.status) return "unverified";
  if (r.status === "likely" && (r.basis === "family_memory" || r.basis === "secondary_compilation")) return "unverified";
  return STATUS[r.status] ? r.status : "unverified";
}

function Badge({ rel }: { rel?: Rel }) {
  const s = STATUS[statusKey(rel)];
  return (
    <span title={s.help} className={`ml-2 inline-block rounded border px-1.5 py-0.5 text-[11px] font-medium no-underline ${s.cls}`}>
      {s.label}
    </span>
  );
}

function yearsOf(p?: Person) {
  if (!p || p.living) return "";
  const find = (t: string) => {
    const e = p.events?.find((e) => e.type === t && e.date);
    const m = e?.date?.match(/\b(1\d{3}|20\d{2})\b/);
    return m?.[1] ?? "";
  };
  const b = find("birth") || find("baptism");
  const d = find("death") || find("burial");
  if (!b && !d) return "";
  return `${b || "?"}–${d || "?"}`;
}

let currentSearch = "";
const withParam = (k: string, v: string) => {
  const q = new URLSearchParams(currentSearch);
  q.set(k, v);
  return `?${q.toString()}`;
};

function PersonLink({ id }: { id?: string }) {
  const p = id ? byId.get(id) : undefined;
  if (!p) return <span>Unknown</span>;
  return (
    <Link to={withParam("p", p.id)} preventScrollReset className="text-blue-700 underline-offset-2 hover:underline">
      {p.name}
      {yearsOf(p) && <span className="ml-1 text-zinc-500">({yearsOf(p)})</span>}
    </Link>
  );
}

// Ancestors of the root, by generation. A person reached twice keeps the nearest generation.
function generations(root: string) {
  const gen = new Map<string, number>([[root, 0]]);
  const queue = [root];
  while (queue.length) {
    const id = queue.shift()!;
    for (const r of parentsOf.get(id) ?? []) {
      if (r.parent && !gen.has(r.parent)) {
        gen.set(r.parent, gen.get(id)! + 1);
        queue.push(r.parent);
      }
    }
  }
  const out: string[][] = [];
  for (const [id, g] of gen) (out[g] ??= []).push(id);
  return out;
}


// ---------- Pedigree chart ----------
const COL_W = 230;
const CARD_W = 200;
const CARD_H = 46;
const LEAF_H = 54;

const STATUS_STROKE: Record<string, string> = {
  documented: "#059669",
  strongly_supported: "#0284c7",
  likely: "#d97706",
  unverified: "#fb923c",
  candidate: "#a1a1aa",
};

const rank = (r: Rel) => ({ documented: 0, strongly_supported: 1, likely: 2, candidate: 4 } as Record<string, number>)[r.status ?? ""] ?? 3;

// Father in the top slot, mother in the bottom slot; the best-supported link wins each slot.
function parentPair(id: string): [Rel | undefined, Rel | undefined] {
  const ps = [...(parentsOf.get(id) ?? [])].sort((a, b) => rank(a) - rank(b));
  let father: Rel | undefined;
  let mother: Rel | undefined;
  for (const r of ps) {
    const sex = byId.get(r.parent ?? "")?.sex;
    if (sex === "F") mother ??= r;
    else if (sex === "M") father ??= r;
  }
  for (const r of ps) {
    if (r === father || r === mother) continue;
    if (!father && byId.get(r.parent ?? "")?.sex !== "F") father = r;
    else if (!mother && byId.get(r.parent ?? "")?.sex !== "M") mother = r;
  }
  return [father, mother];
}

type Slot = { g: number; i: number; id?: string; rel?: Rel; childSlot?: number };

function pedigreeSlots(root: string, depth: number) {
  const slots: Slot[][] = [[{ g: 0, i: 0, id: root }]];
  for (let g = 1; g < depth; g++) {
    const row: Slot[] = [];
    for (const child of slots[g - 1]) {
      const [f, m] = child.id ? parentPair(child.id) : [undefined, undefined];
      row.push({ g, i: child.i * 2, id: f?.parent, rel: f, childSlot: child.i });
      row.push({ g, i: child.i * 2 + 1, id: m?.parent, rel: m, childSlot: child.i });
    }
    slots.push(row);
  }
  return slots;
}

function Pedigree({ root, depth, selected, href }: { root: string; depth: number; selected: string; href: (p: Record<string, string>) => string }) {
  const slots = pedigreeSlots(root, depth);
  // Drop trailing generations that are entirely unknown.
  while (slots.length > 1 && slots[slots.length - 1].every((s) => !s.id)) slots.pop();
  const G = slots.length;
  const leaves = 2 ** (G - 1);
  const height = leaves * LEAF_H;
  const width = (G - 1) * COL_W + CARD_W + 8;
  const cy = (g: number, i: number) => ((i + 0.5) * height) / 2 ** g;

  return (
    <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-zinc-50 p-3">
      <div className="relative" style={{ width, height }}>
        <svg className="absolute inset-0" width={width} height={height}>
          {slots.slice(1).flat().map((s) => {
            const x1 = (s.g - 1) * COL_W + CARD_W;
            const y1 = cy(s.g - 1, s.childSlot!);
            const x2 = s.g * COL_W;
            const y2 = cy(s.g, s.i);
            const mid = x1 + (x2 - x1) / 2;
            const k = s.id ? statusKey(s.rel) : "candidate";
            const parentKnown = slots[s.g - 1].find((c) => c.i === s.childSlot)?.id;
            if (!parentKnown) return null;
            return (
              <path
                key={`${s.g}-${s.i}`}
                d={`M${x1},${y1} H${mid} V${y2} H${x2}`}
                fill="none"
                stroke={STATUS_STROKE[k]}
                strokeWidth={s.id ? 2 : 1}
                strokeDasharray={!s.id || k === "candidate" || k === "unverified" ? "4 3" : undefined}
              />
            );
          })}
        </svg>
        {slots.flat().map((s) => {
          const childKnown = s.g === 0 || slots[s.g - 1].find((c) => c.i === s.childSlot)?.id;
          if (!childKnown) return null;
          const top = cy(s.g, s.i) - CARD_H / 2;
          const left = s.g * COL_W;
          const p = s.id ? byId.get(s.id) : undefined;
          if (!p)
            return (
              <div
                key={`${s.g}-${s.i}`}
                className="absolute flex items-center rounded border border-dashed border-zinc-300 px-2 text-xs text-zinc-400"
                style={{ top, left, width: CARD_W, height: CARD_H }}
              >
                {s.i % 2 === 0 ? "Father" : "Mother"} not yet found
              </div>
            );
          const k = s.g === 0 ? "documented" : statusKey(s.rel);
          return (
            <Link
              key={`${s.g}-${s.i}`}
              to={href({ p: p.id })}
              preventScrollReset
              title={s.g > 0 ? `Link to child: ${STATUS[k].label}` : undefined}
              className={`absolute flex flex-col justify-center overflow-hidden rounded border bg-white px-2 leading-tight shadow-sm hover:border-blue-500 ${
                p.id === selected ? "border-blue-600 ring-2 ring-blue-200" : "border-zinc-300"
              } ${s.g > 0 && k === "candidate" ? "opacity-60" : ""}`}
              style={{ top, left, width: CARD_W, height: CARD_H, borderLeft: `4px solid ${s.g > 0 ? STATUS_STROKE[k] : "#3f3f46"}` }}
            >
              <span className="truncate text-[13px] font-medium">{p.name}</span>
              <span className="text-[11px] text-zinc-500">{p.living ? "Living" : yearsOf(p) || " "}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

const GEN_NAMES = ["You", "Parents", "Grandparents", "Great-grandparents"];
const genName = (g: number) => GEN_NAMES[g] ?? `${g - 2}x great-grandparents`;

export default function ClaudeTree() {
  const [params] = useSearchParams();
  const selected = byId.get(params.get("p") ?? "") ?? byId.get(data.root)!;
  const chartRoot = byId.get(params.get("root") ?? "")?.id ?? data.root;
  const depth = Math.min(8, Math.max(3, Number(params.get("g")) || 5));
  const href = (over: Record<string, string>) => {
    const q = new URLSearchParams(params);
    for (const [k, v] of Object.entries(over)) q.set(k, v);
    return `?${q.toString()}`;
  };
  currentSearch = params.toString();
  const gens = generations(data.root);
  const reached = new Set(gens.flat());
  const others = people.filter((p) => !reached.has(p.id)).sort((a, b) => a.name.localeCompare(b.name));

  return (
    <main className="mx-auto max-w-6xl bg-white px-4 py-8 font-sans text-[15px] text-zinc-900">
      <meta name="robots" content="noindex, nofollow" />
      <title>Family tree (work in progress)</title>

      <h1 className="text-2xl font-semibold">Bolnick family tree</h1>
      <p className="mt-2 max-w-3xl text-zinc-700">
        This is a work in progress. Every parent–child link is being checked against original records (births,
        marriages, deaths, censuses, passenger lists), and each link shows how far that check has got. Living
        relatives are listed by name only. Last updated {data.exported}.
      </p>

      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        {Object.entries(STATUS).map(([k, s]) => (
          <div key={k} className="flex items-center">
            <span className={`rounded border px-1.5 py-0.5 text-[11px] font-medium ${s.cls}`}>{s.label}</span>
            <span className="ml-2 text-zinc-600">{s.help}</span>
          </div>
        ))}
      </div>

      <section className="mt-8">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h2 className="text-lg font-semibold">Tree of {byId.get(chartRoot)?.name}</h2>
          <span className="text-sm text-zinc-600">Generations:</span>
          {[4, 5, 6, 7, 8].map((n) => (
            <Link key={n} to={href({ g: String(n) })} preventScrollReset className={`text-sm ${n === depth ? "font-semibold text-zinc-900" : "text-blue-700 hover:underline"}`}>
              {n}
            </Link>
          ))}
          {chartRoot !== data.root && (
            <Link to={href({ root: data.root, p: data.root })} preventScrollReset className="text-sm text-blue-700 hover:underline">
              Back to {byId.get(data.root)?.name}
            </Link>
          )}
        </div>
        <p className="mt-1 text-sm text-zinc-600">
          Click a person for details. Line colours match the labels above; dashed lines are unverified or doubtful.
        </p>
        <div className="mt-3">
          <Pedigree root={chartRoot} depth={depth} selected={selected.id} href={href} />
        </div>
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <section>
          <h2 className="text-lg font-semibold">Ancestors</h2>
          {gens.map((ids, g) => (
            <div key={g} className="mt-4">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
                {genName(g)} <span className="font-normal normal-case">({ids.length})</span>
              </h3>
              <ul className="mt-1 grid gap-1 sm:grid-cols-2">
                {ids.map((id) => {
                  const childLinks = (childrenOf.get(id) ?? []).filter((r) => r.child && reached.has(r.child));
                  return (
                    <li key={id} className={`rounded px-2 py-1 ${id === selected.id ? "bg-blue-50" : ""}`}>
                      <PersonLink id={id} />
                      {g > 0 && childLinks.slice(0, 1).map((r, i) => <Badge key={i} rel={r} />)}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}

          {others.length > 0 && (
            <div className="mt-8">
              <h2 className="text-lg font-semibold">Other relatives</h2>
              <p className="text-sm text-zinc-600">Siblings, spouses, and people not on a direct line.</p>
              <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                {others.map((p) => (
                  <li key={p.id} className={`rounded px-2 py-1 ${p.id === selected.id ? "bg-blue-50" : ""}`}>
                    <PersonLink id={p.id} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <aside className="lg:sticky lg:top-4 lg:self-start">
          <PersonDetail p={selected} centerHref={selected.id !== chartRoot ? href({ root: selected.id, p: selected.id }) : undefined} />
        </aside>
      </div>
    </main>
  );
}

function PersonDetail({ p, centerHref }: { p: Person; centerHref?: string }) {
  const parents = parentsOf.get(p.id) ?? [];
  const children = childrenOf.get(p.id) ?? [];
  const spouses = spousesOf.get(p.id) ?? [];
  const srcIds = Array.from(new Set([...(p.sources ?? []), ...(p.events ?? []).map((e) => e.source).filter(Boolean)])) as string[];

  return (
    <div className="rounded-lg border border-zinc-200 p-4">
      <h2 className="text-xl font-semibold">{p.name}</h2>
      {centerHref && (
        <Link to={centerHref} preventScrollReset className="text-sm text-blue-700 hover:underline">
          Show {p.name.split(" ")[0]}'s tree
        </Link>
      )}
      {yearsOf(p) && <div className="text-zinc-600">{yearsOf(p)}</div>}
      {p.living && <p className="mt-2 text-sm text-zinc-600">Living. Details are kept private.</p>}
      {p.aliases && p.aliases.length > 0 && (
        <div className="mt-1 text-sm text-zinc-600">Also recorded as: {p.aliases.join(", ")}</div>
      )}
      {p.summary && <p className="mt-3 text-sm leading-relaxed text-zinc-800">{p.summary}</p>}

      <RelList title="Parents" rels={parents} other={(r) => r.parent} />
      <RelList title="Spouses" rels={spouses} other={(r) => (r.person1 === p.id ? r.person2 : r.person1)} />
      <RelList title="Children" rels={children} other={(r) => r.child} />

      {p.events && p.events.length > 0 && (
        <div className="mt-4">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Events</h3>
          <ul className="mt-1 space-y-1 text-sm">
            {p.events.map((e, i) => (
              <li key={i}>
                <span className="font-medium capitalize">{e.type}</span>
                {e.date && <span> {e.date}</span>}
                {e.place && <span className="text-zinc-600">, {e.place}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {srcIds.length > 0 && (
        <div className="mt-4">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Sources</h3>
          <ul className="mt-1 space-y-2 text-sm">
            {srcIds.map((id) => {
              const s = sourceById.get(id);
              if (!s) return null;
              return (
                <li key={id}>
                  <div className="font-medium">{s.title}</div>
                  {s.review && <div className="text-zinc-600">{s.review}</div>}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

function RelList({ title, rels, other }: { title: string; rels: Rel[]; other: (r: Rel) => string | undefined }) {
  if (!rels.length) return null;
  return (
    <div className="mt-4">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">{title}</h3>
      <ul className="mt-1 space-y-1 text-sm">
        {rels.map((r, i) => (
          <li key={i}>
            <PersonLink id={other(r)} />
            <Badge rel={r} />
            {r.note && <div className="text-xs text-zinc-500">{r.note}</div>}
          </li>
        ))}
      </ul>
    </div>
  );
}
