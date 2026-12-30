import { sql } from "@vercel/postgres";

export type CommentStatus = "pending" | "approved" | "rejected";

export interface FamilyComment {
  id: number;
  person_id: string;
  author_name: string;
  relationship: string | null;
  body: string;
  status: CommentStatus;
  created_at: Date;
  reviewed_at: Date | null;
}

let ready: Promise<unknown> | null = null;

function ensureTable() {
  ready ??= (async () => {
    await sql`
      CREATE TABLE IF NOT EXISTS family_comments (
        id SERIAL PRIMARY KEY,
        person_id TEXT NOT NULL,
        author_name TEXT NOT NULL,
        relationship TEXT,
        body TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT NOW(),
        reviewed_at TIMESTAMP
      )
    `;
    await sql`CREATE INDEX IF NOT EXISTS family_comments_person_status ON family_comments (person_id, status)`;
  })().catch((err) => {
    ready = null;
    throw err;
  });
  return ready;
}

export async function getApprovedComments(personId: string) {
  await ensureTable();
  const { rows } = await sql<Pick<FamilyComment, "id" | "author_name" | "relationship" | "body" | "created_at">>`
    SELECT id, author_name, relationship, body, created_at FROM family_comments
    WHERE person_id = ${personId} AND status = 'approved'
    ORDER BY created_at ASC
  `;
  return rows;
}

export async function getAllComments() {
  await ensureTable();
  const { rows } = await sql<FamilyComment>`
    SELECT * FROM family_comments
    ORDER BY (status = 'pending') DESC, created_at DESC
  `;
  return rows;
}

export async function createComment(data: {
  person_id: string;
  author_name: string;
  relationship: string | null;
  body: string;
}) {
  await ensureTable();
  await sql`
    INSERT INTO family_comments (person_id, author_name, relationship, body)
    VALUES (${data.person_id}, ${data.author_name}, ${data.relationship}, ${data.body})
  `;
}

export async function setCommentStatus(id: number, status: CommentStatus) {
  await ensureTable();
  await sql`
    UPDATE family_comments SET status = ${status}, reviewed_at = NOW() WHERE id = ${id}
  `;
}
