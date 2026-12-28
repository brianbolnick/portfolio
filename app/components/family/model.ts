import data from "~/data/family-tree.json";

export type Event = {
  type: string;
  date?: string;
  place?: string;
  status?: string;
  source?: string;
  geo?: number[];
};
export type Person = {
  id: string;
  name: string;
  living?: boolean;
  aliases?: string[];
  sex?: string;
  summary?: string;
  events?: Event[];
  sources?: string[];
};
export type Rel = {
  type: string;
  parent?: string;
  child?: string;
  person1?: string;
  person2?: string;
  status?: string;
  basis?: string;
  note?: string;
};
export type Source = {
  id: string;
  title?: string;
  type?: string;
  source_grade?: string;
  url?: string;
  review?: string;
};

export const ROOT = data.root as string;
export const EXPORTED = data.exported as string;
export const people = data.people as Person[];
export const rels = data.relationships as Rel[];
export const sources = data.sources as Source[];
export const byId = new Map(people.map((p) => [p.id, p]));
export const sourceById = new Map(sources.map((s) => [s.id, s]));

export const parentsOf = new Map<string, Rel[]>();
export const childrenOf = new Map<string, Rel[]>();
export const spousesOf = new Map<string, Rel[]>();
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

// ---------- Evidence status ----------
export type StatusKey = "confirmed" | "documented" | "strongly_supported" | "likely" | "unverified" | "candidate";

export const STATUS: Record<StatusKey, { label: string; help: string }> = {
  confirmed: { label: "Confirmed by family", help: "Confirmed by Brian from personal knowledge." },
  documented: { label: "Documented", help: "An original record we read names this relationship." },
  strongly_supported: { label: "Strongly supported", help: "Several records agree; no single record proves it outright." },
  likely: { label: "Likely", help: "Indexes or indirect records support it; the original isn't read yet." },
  unverified: { label: "Unverified", help: "From the old family tree or someone else's tree. Not yet checked." },
  candidate: { label: "Doubtful", help: "A lead only, or found to be wrong. Kept so it isn't re-added." },
};

export function statusKey(r?: Rel): StatusKey {
  if (r?.basis === "owner_confirmed") return "confirmed";
  if (!r?.status) return "unverified";
  if (r.status === "likely" && (r.basis === "family_memory" || r.basis === "secondary_compilation")) return "unverified";
  return (r.status in STATUS ? r.status : "unverified") as StatusKey;
}
export const isSolid = (k: StatusKey) => k === "confirmed" || k === "documented" || k === "strongly_supported" || k === "likely";

// ---------- Years ----------
const yearIn = (s?: string) => {
  const m = s?.match(/\b(1\d{3}|20\d{2})\b/);
  return m ? Number(m[1]) : undefined;
};
export const eventYear = (e: Event) => yearIn(e.date);
export function lifeYears(p?: Person) {
  if (!p || p.living) return { birth: undefined, death: undefined };
  const find = (...types: string[]) => {
    for (const t of types) {
      const e = p.events?.find((e) => e.type === t && eventYear(e));
      if (e) return eventYear(e);
    }
    return undefined;
  };
  return { birth: find("birth", "baptism"), death: find("death", "burial") };
}
export function yearsLabel(p?: Person) {
  if (!p) return "";
  if (p.living) return "Living";
  const { birth, death } = lifeYears(p);
  if (!birth && !death) return "";
  return `${birth ?? "?"}–${death ?? "?"}`;
}

// ---------- Ahnentafel (1 = root, 2n = father, 2n+1 = mother) ----------
const rank = (r: Rel) =>
  ({ documented: 0, strongly_supported: 1, likely: 2, candidate: 4 } as Record<string, number>)[r.status ?? ""] ?? 3;

export function parentPair(id: string): [Rel | undefined, Rel | undefined] {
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

export type Slot = { n: number; id?: string; rel?: Rel };

export function ahnentafel(root: string, depth: number) {
  const slots = new Map<number, Slot>([[1, { n: 1, id: root }]]);
  for (let n = 1; n < 2 ** (depth - 1); n++) {
    const s = slots.get(n);
    if (!s?.id) continue;
    const [f, m] = parentPair(s.id);
    if (f?.parent) slots.set(2 * n, { n: 2 * n, id: f.parent, rel: f });
    if (m?.parent) slots.set(2 * n + 1, { n: 2 * n + 1, id: m.parent, rel: m });
  }
  return slots;
}
export const generationOf = (n: number) => Math.floor(Math.log2(n));

// ---------- Family lines (the four grandparents of the root) ----------
export type LineKey = "bolnick" | "stone" | "pfriender" | "pileri" | "self";
export const LINES: Record<LineKey, { label: string; color: string; tint: string }> = {
  bolnick: { label: "Bolnick", color: "#A13D2D", tint: "#F1D9D2" },
  stone: { label: "Stone & Herman", color: "#2D5D7B", tint: "#D5E3EC" },
  pfriender: { label: "Pfriender & Reissman", color: "#4D7A3A", tint: "#DCE8D3" },
  pileri: { label: "Pileri & La Rosa", color: "#B5832A", tint: "#F2E5C8" },
  self: { label: "", color: "#2B2722", tint: "#E7E1D6" },
};
const LINE_BY_GRANDPARENT: Record<number, LineKey> = { 4: "bolnick", 5: "stone", 6: "pfriender", 7: "pileri" };
export function lineOfSlot(n: number): LineKey {
  if (n < 4) return "self";
  let k = n;
  while (k >= 8) k = Math.floor(k / 2);
  return LINE_BY_GRANDPARENT[k];
}

export const ROOT_SLOTS = ahnentafel(ROOT, 12);
export const slotOfPerson = new Map<string, number>();
for (const [n, s] of ROOT_SLOTS) if (s.id && !slotOfPerson.has(s.id)) slotOfPerson.set(s.id, n);

// Line for anyone: their own slot, else the nearest relative who has one.
export const lineOfPerson = new Map<string, LineKey>();
{
  const queue: string[] = [];
  for (const [id, n] of slotOfPerson) {
    lineOfPerson.set(id, lineOfSlot(n));
    queue.push(id);
  }
  while (queue.length) {
    const id = queue.shift()!;
    const line = lineOfPerson.get(id)!;
    const near = [
      ...(childrenOf.get(id) ?? []).map((r) => r.child),
      ...(parentsOf.get(id) ?? []).map((r) => r.parent),
      ...(spousesOf.get(id) ?? []).map((r) => (r.person1 === id ? r.person2 : r.person1)),
    ];
    for (const o of near) {
      if (o && !lineOfPerson.has(o)) {
        lineOfPerson.set(o, line);
        queue.push(o);
      }
    }
  }
}
