import { data } from "react-router";
import { createComment, getApprovedComments } from "~/server/comments.server";
import type { Route } from "./+types/family.comments";

const ID = /^[A-Za-z0-9_-]{1,80}$/;

export async function loader({ request }: Route.LoaderArgs) {
  const personId = new URL(request.url).searchParams.get("person") || "";
  if (!ID.test(personId)) return data({ comments: [] }, { status: 400 });
  const comments = await getApprovedComments(personId);
  return data(
    {
      comments: comments.map((c) => ({
        id: c.id,
        author: c.author_name,
        relationship: c.relationship,
        body: c.body,
        date: new Date(c.created_at).toISOString().slice(0, 10),
      })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function action({ request }: Route.ActionArgs) {
  if (request.method !== "POST") return data({ ok: false }, { status: 405 });
  const form = await request.formData();
  // Honeypot: real visitors never see or fill this field.
  if (String(form.get("website") || "").trim()) return data({ ok: true });

  const personId = String(form.get("person_id") || "");
  const author = String(form.get("author_name") || "").trim();
  const relationship = String(form.get("relationship") || "").trim();
  const body = String(form.get("body") || "").trim();

  if (!ID.test(personId)) return data({ ok: false, error: "Unknown person." }, { status: 400 });
  if (!author || author.length > 80) return data({ ok: false, error: "Add your name." }, { status: 400 });
  if (relationship.length > 80) return data({ ok: false, error: "Keep the relationship short." }, { status: 400 });
  if (body.length < 3 || body.length > 2000) {
    return data({ ok: false, error: "Write between 3 and 2,000 characters." }, { status: 400 });
  }

  await createComment({ person_id: personId, author_name: author, relationship: relationship || null, body });
  return data({ ok: true });
}
