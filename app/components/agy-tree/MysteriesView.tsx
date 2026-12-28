import { CheckCircle2, HelpCircle, Users } from "./icons";
import type { FamilyDataset } from "./types";

export function MysteriesView({
  data,
  onSelectPerson,
}: {
  data: FamilyDataset;
  onSelectPerson: (id: string) => void;
}) {
  const open = data.mysteries.filter((m) => m.status === "open");
  const resolved = data.mysteries.filter((m) => m.status === "resolved");

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-amber-300">
          <HelpCircle className="h-4 w-4" /> Open Questions ({open.length})
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {open.map((m) => {
            const color = data.branches[m.branch]?.color ?? "#f59e0b";
            return (
              <div
                key={m.id}
                className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4"
                style={{ borderLeftWidth: "4px", borderLeftColor: color }}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-slate-400">{m.id}</span>
                  <div className="flex items-center gap-2">
                    {m.for_relatives && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                        <Users className="h-3 w-3" /> Family input welcome
                      </span>
                    )}
                    <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] uppercase text-slate-300">
                      {m.priority}
                    </span>
                  </div>
                </div>
                <h4 className="mt-2 font-semibold text-white">{m.title}</h4>
                <p className="mt-1.5 text-sm text-slate-300">{m.question}</p>
                {m.next_record && (
                  <p className="mt-2 text-xs text-sky-300">Next record: {m.next_record}</p>
                )}
                {m.person_id && data.people[m.person_id] && (
                  <button
                    onClick={() => onSelectPerson(m.person_id!)}
                    className="mt-3 text-xs font-medium text-amber-300 hover:underline"
                  >
                    Inspect {data.people[m.person_id].name} ({m.person_id}) →
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {resolved.length > 0 && (
        <section className="space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-emerald-400">
            <CheckCircle2 className="h-4 w-4" /> Solved Questions ({resolved.length})
          </h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {resolved.map((m) => (
              <div key={m.id} className="rounded-xl border border-emerald-500/20 bg-emerald-950/10 p-4 text-sm">
                <div className="font-semibold text-emerald-200">{m.title}</div>
                <p className="mt-1 text-xs text-slate-300">{m.question}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
