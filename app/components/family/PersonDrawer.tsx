import { Link } from "react-router";
import {
  byId,
  cleanReview,
  childrenOf,
  initials,
  isPublicRecordUrl,
  kinship,
  LINES,
  lineOfPerson,
  parentsOf,
  recordKind,
  sourcesOfPerson,
  spousesOf,
  STATUS,
  statusKey,
  yearsLabel,
  type Person,
  type Rel,
} from "./model";

const TABS = [
  { key: "story", label: "Story" },
  { key: "family", label: "Family" },
  { key: "sources", label: "Sources" },
  { key: "notes", label: "Notes" },
] as const;
export type DrawerTab = (typeof TABS)[number]["key"];

const MUTED = "#7A7367";

export function PersonDrawer({
  p,
  tab,
  href,
  hrefFor,
}: {
  p: Person;
  tab: DrawerTab;
  href: (over: Record<string, string | null>) => string;
  hrefFor: (id: string) => string;
}) {
  const line = LINES[lineOfPerson.get(p.id) ?? "self"];
  const kin = kinship(p.id);
  const srcs = sourcesOfPerson(p);
  const parents = parentsOf.get(p.id) ?? [];
  const spouses = spousesOf.get(p.id) ?? [];
  const children = childrenOf.get(p.id) ?? [];

  return (
    <aside className="pointer-events-auto absolute inset-x-2 bottom-2 top-16 z-30 flex flex-col overflow-hidden rounded-2xl border border-black/5 bg-[#FBFAF7] shadow-[0_8px_40px_rgba(30,25,20,0.12)] sm:inset-x-auto sm:right-4 sm:top-4 sm:bottom-4 sm:w-[430px]">
      <div className="flex items-center justify-end gap-1 px-3 pt-3">
        <Link
          to={href({ p: null, ptab: null })}
          preventScrollReset
          aria-label="Close"
          className="flex h-8 w-8 items-center justify-center rounded-full text-[#4A453E] hover:bg-black/5"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
            <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto px-6 pb-8">
        <div className="flex items-center gap-4">
          <div
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full font-['Instrument_Serif'] text-2xl italic"
            style={{ background: line.tint, color: line.color }}
          >
            {initials(p.name)}
          </div>
          <div className="min-w-0">
            <h2 className="font-['Instrument_Serif'] text-[32px] leading-[1.05] text-[#24211D]">{p.name}</h2>
            <p className="mt-1 text-[13px]" style={{ color: MUTED }}>
              {[kin, yearsLabel(p)].filter(Boolean).join(" · ")}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2">
          <Link
            to={href({ tab: "tree", p: p.id })}
            preventScrollReset
            className="rounded-full bg-[#24211D] px-4 py-2 text-center text-[13px] font-medium text-white hover:bg-black"
          >
            Show in tree
          </Link>
          {!p.living ? (
            <Link
              to={href({ tab: "tree", root: p.id, p: p.id })}
              preventScrollReset
              className="rounded-full border border-black/10 bg-white px-4 py-2 text-center text-[13px] font-medium hover:bg-[#F3F1EC]"
            >
              Their ancestors
            </Link>
          ) : (
            <span />
          )}
        </div>

        <nav className="mt-5 grid grid-cols-4 rounded-full bg-[#EFECE6] p-1 text-[13px]">
          {TABS.map((t) => (
            <Link
              key={t.key}
              to={href({ ptab: t.key })}
              preventScrollReset
              className={`rounded-full py-1.5 text-center ${t.key === tab ? "bg-white font-medium shadow-sm" : "text-[#5E584F] hover:text-[#24211D]"}`}
            >
              {t.label}
            </Link>
          ))}
        </nav>

        {p.living ? (
          <p className="mt-6 text-[14px] leading-relaxed" style={{ color: MUTED }}>
            Living. Only names and relationships are shown for living relatives.
          </p>
        ) : null}

        {tab === "story" && !p.living && (
          <>
            {p.summary && <p className="mt-6 text-[15px] leading-[1.65] text-[#2E2A25]">{p.summary}</p>}
            {p.aliases && p.aliases.length > 0 && (
              <p className="mt-3 text-[13px]" style={{ color: MUTED }}>
                Also recorded as {p.aliases.join(", ")}
              </p>
            )}
            {srcs.length > 0 && (
              <Section title="Records" aside={`${srcs.length}`}>
                <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                  {srcs.map((s) => (
                    <Link
                      key={s.id}
                      to={href({ tab: "artifacts", doc: s.id })}
                      preventScrollReset
                      className="flex h-[104px] w-[86px] shrink-0 flex-col justify-between rounded-md border border-black/10 bg-[#F6F1E6] p-2 text-left shadow-[0_1px_2px_rgba(0,0,0,0.05)] hover:-translate-y-0.5 hover:shadow-md"
                    >
                      <span className="text-[9px] uppercase tracking-[0.12em] text-[#8A8173]">{recordKind(s)}</span>
                      <span className="line-clamp-3 font-['Instrument_Serif'] text-[13px] leading-[1.1] text-[#2E2A25]">{shortTitle(s.title)}</span>
                      <span className="text-[10px] text-[#8A8173]">{s.year ?? ""}</span>
                    </Link>
                  ))}
                </div>
              </Section>
            )}
            {p.events && p.events.length > 0 && (
              <Section title="Life events">
                <ol className="space-y-2.5 text-[14px]">
                  {p.events.map((e, i) => (
                    <li key={i} className="grid grid-cols-[92px_1fr] gap-3">
                      <span className="tabular-nums" style={{ color: MUTED }}>
                        {e.date || "—"}
                      </span>
                      <span>
                        <span className="capitalize text-[#24211D]">{e.type}</span>
                        {e.place && <span style={{ color: MUTED }}> · {e.place}</span>}
                      </span>
                    </li>
                  ))}
                </ol>
              </Section>
            )}
          </>
        )}

        {tab === "family" && (
          <>
            <Rels title="Parents" rels={parents} other={(r) => r.parent} hrefFor={hrefFor} />
            <Rels title="Spouses" rels={spouses} other={(r) => (r.person1 === p.id ? r.person2 : r.person1)} hrefFor={hrefFor} />
            <Rels title="Children" rels={children} other={(r) => r.child} hrefFor={hrefFor} />
            {!parents.length && !spouses.length && !children.length && <Empty>No family links yet.</Empty>}
          </>
        )}

        {tab === "sources" && !p.living && (
          <Section title="Sources">
            {srcs.length ? (
              <ul className="space-y-4">
                {srcs.map((s) => (
                  <li key={s.id} className="text-[14px]">
                    <Link to={href({ tab: "artifacts", doc: s.id })} preventScrollReset className="font-medium text-[#24211D] hover:underline">
                      {s.title}
                    </Link>
                    {s.review && <p className="mt-1 text-[13px] leading-relaxed" style={{ color: MUTED }}>{cleanReview(s.review)}</p>}
                    {isPublicRecordUrl(s.url) && (
                      <a href={s.url} target="_blank" rel="noreferrer" className="mt-1 inline-block text-[12px] underline decoration-black/20 underline-offset-2">
                        Open the original
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>No records attached yet.</Empty>
            )}
          </Section>
        )}

        {tab === "notes" && (
          <Section title="How each link was checked">
            {[...parents, ...spouses].length ? (
              <ul className="space-y-4 text-[14px]">
                {[...parents, ...spouses].map((r, i) => {
                  const o = byId.get((r.type === "parent" ? r.parent : r.person1 === p.id ? r.person2 : r.person1) ?? "");
                  const k = statusKey(r);
                  return (
                    <li key={i}>
                      <div className="text-[#24211D]">
                        {r.type === "parent" ? "Parent" : "Spouse"}: {o?.name ?? "Unknown"}
                      </div>
                      <div className="text-[13px]" style={{ color: MUTED }}>
                        {STATUS[k].label}. {STATUS[k].help}
                      </div>
                      {r.note && <p className="mt-1 text-[13px] leading-relaxed text-[#4A453E]">{r.note}</p>}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <Empty>Nothing recorded yet.</Empty>
            )}
          </Section>
        )}
      </div>
    </aside>
  );
}

export function shortTitle(t?: string) {
  if (!t) return "";
  const x = t.replace(/^(NYC|Web:)\s*/i, "").split(":")[0].trim();
  return x.charAt(0).toUpperCase() + x.slice(1);
}

function Section({ title, aside, children }: { title: string; aside?: string; children: React.ReactNode }) {
  return (
    <section className="mt-7">
      <div className="mb-3 flex items-baseline justify-between">
        <h3 className="font-['Instrument_Serif'] text-[22px] text-[#24211D]">{title}</h3>
        {aside && <span className="text-[12px]" style={{ color: MUTED }}>{aside}</span>}
      </div>
      {children}
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="mt-6 text-[14px]" style={{ color: MUTED }}>{children}</p>;
}

function Rels({ title, rels, other, hrefFor }: { title: string; rels: Rel[]; other: (r: Rel) => string | undefined; hrefFor: (id: string) => string }) {
  if (!rels.length) return null;
  return (
    <Section title={title}>
      <ul className="space-y-1">
        {rels.map((r, i) => {
          const o = byId.get(other(r) ?? "");
          const L = LINES[lineOfPerson.get(o?.id ?? "") ?? "self"];
          const k = statusKey(r);
          return (
            <li key={i}>
              <Link to={o ? hrefFor(o.id) : "#"} preventScrollReset className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-black/[0.03]">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-['Instrument_Serif'] text-[15px] italic"
                  style={{ background: L.tint, color: L.color }}
                >
                  {o ? initials(o.name) : "?"}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] text-[#24211D]">{o?.name ?? "Unknown"}</span>
                  <span className="block text-[12px]" style={{ color: MUTED }}>
                    {[yearsLabel(o), STATUS[k].label].filter(Boolean).join(" · ")}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
