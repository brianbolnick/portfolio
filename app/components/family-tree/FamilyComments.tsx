import { useEffect, useState } from "react";

interface PublicComment {
  id: number;
  author: string;
  relationship: string | null;
  body: string;
  date: string;
}

const field =
  "w-full rounded-xl border border-black/[0.1] bg-white px-3 py-2 text-xs text-[#1D1C1A] placeholder:text-[#9A958A] focus:border-[#1D1C1A]/40 focus:outline-none";

export function FamilyComments({ personId, personName }: { personId: string; personName: string }) {
  const [comments, setComments] = useState<PublicComment[] | null>(null);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    setComments(null);
    setOpen(false);
    setStatus("idle");
    fetch(`/family/comments?person=${encodeURIComponent(personId)}`)
      .then((r) => (r.ok ? r.json() : { comments: [] }))
      .then((d) => live && setComments(d.comments ?? []))
      .catch(() => live && setComments([]));
    return () => {
      live = false;
    };
  }, [personId]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    form.set("person_id", personId);
    setStatus("sending");
    setError("");
    try {
      const res = await fetch("/family/comments", { method: "POST", body: form });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d.ok) {
        setError(d.error || "Could not send. Try again.");
        setStatus("error");
        return;
      }
      setStatus("sent");
    } catch {
      setError("Could not send. Try again.");
      setStatus("error");
    }
  }

  return (
    <div className="rounded-2xl border border-black/[0.07] bg-white/80 p-3.5">
      <div className="font-semibold text-[#1D1C1A]">Family memories</div>

      {comments && comments.length > 0 && (
        <ul className="mt-2 space-y-3">
          {comments.map((c) => (
            <li key={c.id}>
              <p className="whitespace-pre-line text-[#3D3A34]">{c.body}</p>
              <p className="mt-0.5 text-[#7A756C]">
                {c.author}
                {c.relationship ? `, ${c.relationship}` : ""} · {c.date}
              </p>
            </li>
          ))}
        </ul>
      )}

      {status === "sent" ? (
        <p className="mt-2 text-[#5C584F]">Thanks. It will show here once Brian reviews it.</p>
      ) : !open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-2 rounded-full border border-black/[0.1] px-3 py-1.5 font-medium text-[#1D1C1A] transition hover:bg-[#EFECE4]"
        >
          Add a memory or correction about {personName.split(" ")[0]}
        </button>
      ) : (
        <form onSubmit={submit} className="mt-2 space-y-2">
          <textarea name="body" required minLength={3} maxLength={2000} rows={4} placeholder="What do you remember?" className={field} />
          <div className="grid grid-cols-2 gap-2">
            <input name="author_name" required maxLength={80} placeholder="Your name" className={field} />
            <input name="relationship" maxLength={80} placeholder="Relationship (optional)" className={field} />
          </div>
          <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
          {status === "error" && <p className="text-[#9A3B2E]">{error}</p>}
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={status === "sending"}
              className="rounded-full bg-[#1D1C1A] px-3.5 py-1.5 font-medium text-white transition disabled:opacity-50"
            >
              {status === "sending" ? "Sending" : "Send"}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="px-2 py-1.5 text-[#6B675E] hover:text-[#1D1C1A]">
              Cancel
            </button>
          </div>
          <p className="text-[#7A756C]">Brian reviews each note before it appears.</p>
        </form>
      )}
    </div>
  );
}
