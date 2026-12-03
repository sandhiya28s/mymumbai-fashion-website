CREATE TABLE IF NOT EXISTS homepage_content (
  id text PRIMARY KEY,
  draft_sections jsonb NOT NULL,
  published_sections jsonb NOT NULL,
  updated_at timestamp NOT NULL DEFAULT now()
);
