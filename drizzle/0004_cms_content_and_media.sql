ALTER TABLE categories ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '';
ALTER TABLE categories ADD COLUMN IF NOT EXISTS banner_image text;
ALTER TABLE categories ADD COLUMN IF NOT EXISTS additional_images text[] NOT NULL DEFAULT ARRAY[]::text[];

CREATE TABLE IF NOT EXISTS website_pages (
  slug text PRIMARY KEY,
  draft_content jsonb NOT NULL,
  published_content jsonb,
  updated_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS media_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  public_id text NOT NULL UNIQUE,
  url text NOT NULL,
  resource_type text NOT NULL,
  format text NOT NULL,
  bytes integer NOT NULL,
  original_filename text NOT NULL,
  created_at timestamp NOT NULL DEFAULT now()
);
