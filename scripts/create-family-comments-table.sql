CREATE TABLE IF NOT EXISTS family_comments (
  id SERIAL PRIMARY KEY,
  person_id TEXT NOT NULL,
  author_name TEXT NOT NULL,
  relationship TEXT,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT NOW(),
  reviewed_at TIMESTAMP
);
CREATE INDEX IF NOT EXISTS family_comments_person_status ON family_comments (person_id, status);
