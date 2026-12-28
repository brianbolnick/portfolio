import { Link } from "react-router";
import { RECORDS } from "./Artifacts";
import {
  byId,
  generationOf,
  isSolid,
  kinship,
  LINES,
  lifeYears,
  lineOfSlot,
  parentPair,
  ROOT,
  ROOT_SLOTS,
  statusKey,
  type LineKey,
} from "./model";

const ORDER: LineKey[] = ["bolnick", "stone", "pfriender", "pileri"];

export function Summary({ hrefFor, exported }: { hrefFor: (id: string) => string; exported: string }) {
  const slots = [...ROOT_SLOTS.values()].filter((s) => s.n > 1 && s.id);
  const proven = slots.filter((s) => isSolid(statusKey(s.rel))).length;
  const deepest = Math.max(...slots.map((s) => generationOf(s.n)));
  const oldest = Math.min(...slots.map((s) => lifeYears(byId.get(s.id!)).birth ?? 9999));

  const gens = Array.from({ length: Math.min(deepest, 9) }, (_, i) => {
    const g = i + 1;
    const found = slots.filter((s) => generationOf(s.n) === g).length;
    return { g, found, possible: 2 ** g };
  });

  const lines = ORDER.map((k) => {
    const mine = slots.filter((s) => s.n >= 4 && lineOfSlot(s.n) === k);
    const earliest = mine
      .map((s) => ({ s, b: lifeYears(byId.get(s.id!)).birth }))
      .filter((x) => x.b)
      .sort((a, b) => a.b! - b.b!)[0];
    // Where the trail stops: ancestors from generation 3 on whose parents are both unknown.
    const ends = mine.filter((s) => {
      const [f, m] = parentPair(s.id!);
      return generationOf(s.n) >= 3 && !f && !m && !byId.get(s.id!)?.living;
    });
    return { k, count: mine.length, proven: mine.filter((s) => isSolid(statusKey(s.rel))).length, earliest, ends };
  });

  return (
    <div className="absolute inset-0 overflow-y-auto px-5 pb-28 pt-24 sm:px-10">
      <div className="mx-auto max-w-4xl">
        <p className="text-[12px] uppercase tracking-[0.18em] text-[#8A8173]">Work in progress · updated {exported}</p>
        <h1 className="mt-2 font-['Instrument_Serif'] text-5xl leading-[1.02] text-[#24211D] sm:text-6xl">
          {byId.get(ROOT)?.name.split(" ")[0]}'s ancestors, back to {oldest < 9999 ? `the ${Math.floor(oldest / 10) * 10}s` : "the 1800s"}
        </h1>
        <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-[#5E584F]">
          Every parent link is checked against original records. Striped boxes in the tree are links not yet proven. Living relatives are
          shown by name only.
        </p>

        <dl className="mt-10 grid grid-cols-2 gap-6 sm:grid-cols-4">
          {[
            ["Ancestors found", slots.length],
            ["Links backed by records", proven],
            ["Generations", deepest + 1],
            ["Records read", RECORDS.length],
          ].map(([l, v]) => (
            <div key={l as string} className="border-t border-black/10 pt-3">
              <dd className="font-['Instrument_Serif'] text-5xl leading-none text-[#24211D]">{v}</dd>
              <dt className="mt-2 text-[12px] text-[#7A7367]">{l}</dt>
            </div>
          ))}
        </dl>

        <h2 className="mt-14 font-['Instrument_Serif'] text-3xl text-[#24211D]">Four lines</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {lines.map(({ k, count, proven, earliest, ends }) => {
            const L = LINES[k];
            return (
              <div key={k} className="rounded-2xl border border-black/[0.06] p-5" style={{ background: L.tint }}>
                <div className="font-['Instrument_Serif'] text-[26px] leading-tight" style={{ color: "#24211D" }}>
                  {L.label}
                </div>
                <div className="mt-1 text-[13px] text-[#5E584F]">
                  {count} ancestors · {proven} backed by records
                </div>
                {earliest && (
                  <p className="mt-4 text-[14px] text-[#2E2A25]">
                    Earliest:{" "}
                    <Link to={hrefFor(earliest.s.id!)} className="underline decoration-black/20 underline-offset-2">
                      {byId.get(earliest.s.id!)?.name}
                    </Link>{" "}
                    <span className="text-[#6E6557]">b. {earliest.b}</span>
                  </p>
                )}
                {ends.length > 0 && (
                  <div className="mt-4">
                    <div className="text-[12px] text-[#6E6557]">Where the trail stops for now</div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {ends.slice(0, 8).map((s) => (
                        <Link
                          key={s.id}
                          to={hrefFor(s.id!)}
                          className="rounded-full bg-white/70 px-2.5 py-1 text-[12px] text-[#2E2A25] hover:bg-white"
                          title={kinship(s.id!)}
                        >
                          {byId.get(s.id!)?.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <h2 className="mt-14 font-['Instrument_Serif'] text-3xl text-[#24211D]">Generations found</h2>
        <div className="mt-5 space-y-2">
          {gens.map(({ g, found, possible }) => (
            <div key={g} className="grid grid-cols-[150px_1fr_70px] items-center gap-4 text-[13px]">
              <span className="text-[#4A453E]">{genName(g)}</span>
              <div className="h-2 overflow-hidden rounded-full bg-black/[0.06]">
                <div className="h-full rounded-full bg-[#46564F]" style={{ width: `${(found / possible) * 100}%` }} />
              </div>
              <span className="tabular-nums text-[#7A7367]">
                {found} of {possible}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function genName(g: number) {
  if (g === 1) return "Parents";
  if (g === 2) return "Grandparents";
  if (g === 3) return "Great-grandparents";
  const ord = ["", "", "", "", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th"][g];
  return `${ord} great-grandparents`;
}
