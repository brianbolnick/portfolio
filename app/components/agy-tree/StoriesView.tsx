import { BookOpen, Sparkles } from "./icons";
import type { FamilyDataset } from "./types";

export function StoriesView({
  data,
  onSelectPerson,
}: {
  data: FamilyDataset;
  onSelectPerson: (id: string) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {data.stories.map((st) => {
          const color = data.branches[st.branch]?.color ?? "#f59e0b";
          return (
            <article
              key={st.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
              style={{ borderTopWidth: "3px", borderTopColor: color }}
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1.5 font-medium uppercase tracking-wider">
                    <BookOpen className="h-3.5 w-3.5" style={{ color }} />
                    {data.branches[st.branch]?.label.split("(")[0].trim() || st.branch}
                  </span>
                  {st.era && <span className="font-mono text-amber-300">{st.era}</span>}
                </div>
                <h3 className="mt-2 text-lg font-bold text-white">{st.title}</h3>
                <p className="mt-1.5 text-sm font-medium text-slate-300">{st.summary}</p>
                {st.image && (
                  <img
                    src={st.image}
                    alt={st.title}
                    className="mt-3 max-h-56 w-full rounded-xl border border-slate-800 object-cover"
                  />
                )}
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-300/90">{st.body}</p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3">
                <div className="flex flex-wrap gap-1.5">
                  {st.person_ids.map((pid) => {
                    const p = data.people[pid];
                    if (!p) return null;
                    return (
                      <button
                        key={pid}
                        onClick={() => onSelectPerson(pid)}
                        className="rounded-full bg-slate-800 px-2.5 py-1 text-xs font-medium text-sky-300 hover:bg-slate-700"
                      >
                        {p.name}
                      </button>
                    );
                  })}
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                  <Sparkles className="h-3 w-3" /> {st.source_ids.length} cited source{st.source_ids.length === 1 ? "" : "s"}
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
