import { Form, useLoaderData } from "react-router";
import { requireAuth } from "~/server/auth.server";
import { getAllComments, setCommentStatus, type CommentStatus } from "~/server/comments.server";
import type { Route } from "./+types/admin.comments";
import { cn } from "~/lib/cn";

export async function loader({ request }: Route.LoaderArgs) {
  await requireAuth(request);
  const comments = await getAllComments();
  return { comments };
}

export async function action({ request }: Route.ActionArgs) {
  await requireAuth(request);
  const form = await request.formData();
  const id = Number(form.get("id"));
  const status = String(form.get("status")) as CommentStatus;
  if (Number.isInteger(id) && ["pending", "approved", "rejected"].includes(status)) {
    await setCommentStatus(id, status);
  }
  return null;
}

const STATUS_STYLE: Record<string, string> = {
  pending: "text-amber-700",
  approved: "text-emerald-700",
  rejected: "text-text-tertiary",
};

export default function AdminComments() {
  const { comments } = useLoaderData<typeof loader>();
  return (
    <div>
      <h1 className="mb-8 font-display text-2xl font-bold text-text-primary">Family tree comments</h1>
      {comments.length === 0 ? (
        <div className="rounded-xl border border-border p-12 text-center text-text-tertiary">No comments yet.</div>
      ) : (
        <ul className="space-y-4">
          {comments.map((c) => (
            <li key={c.id} className="rounded-xl border border-border p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <div>
                  <a
                    href={`/family/tree?person=${encodeURIComponent(c.person_id)}`}
                    className="font-medium text-text-primary underline decoration-border underline-offset-4"
                  >
                    {c.person_id}
                  </a>
                  <span className="ml-2 text-text-secondary">
                    {c.author_name}
                    {c.relationship ? `, ${c.relationship}` : ""}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className={cn("font-medium capitalize", STATUS_STYLE[c.status])}>{c.status}</span>
                  <span className="text-text-tertiary">{new Date(c.created_at).toISOString().slice(0, 10)}</span>
                </div>
              </div>
              <p className="mt-3 whitespace-pre-line text-text-primary">{c.body}</p>
              <div className="mt-4 flex gap-2">
                {(["approved", "rejected", "pending"] as const)
                  .filter((s) => s !== c.status)
                  .map((s) => (
                    <Form method="post" key={s}>
                      <input type="hidden" name="id" value={c.id} />
                      <input type="hidden" name="status" value={s} />
                      <button
                        type="submit"
                        className="rounded-lg border border-border px-3 py-1.5 text-sm text-text-secondary transition-colors hover:text-text-primary"
                      >
                        {s === "approved" ? "Approve" : s === "rejected" ? "Reject" : "Back to pending"}
                      </button>
                    </Form>
                  ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
