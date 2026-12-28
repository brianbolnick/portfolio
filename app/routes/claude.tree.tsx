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

function PersonLink({ id }: { id?: string }) {
  const p = id ? byId.get(id) : undefined;
  if (!p) return <span>Unknown</span>;
  return (
    <Link to={`?p=${p.id}`} preventScrollReset className="text-blue-700 underline-offset-2 hover:underline">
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

const GEN_NAMES = ["You", "Parents", "Grandparents", "Great-grandparents"];
const genName = (g: number) => GEN_NAMES[g] ?? `${g - 2}x great-grandparents`;

export default function ClaudeTree() {
  const [params] = useSearchParams();
  const selected = byId.get(params.get("p") ?? "") ?? byId.get(data.root)!;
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
          <PersonDetail p={selected} />
        </aside>
      </div>
    </main>
  );
}

function PersonDetail({ p }: { p: Person }) {
  const parents = parentsOf.get(p.id) ?? [];
  const children = childrenOf.get(p.id) ?? [];
  const spouses = spousesOf.get(p.id) ?? [];
  const srcIds = Array.from(new Set([...(p.sources ?? []), ...(p.events ?? []).map((e) => e.source).filter(Boolean)])) as string[];

  return (
    <div className="rounded-lg border border-zinc-200 p-4">
      <h2 className="text-xl font-semibold">{p.name}</h2>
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
