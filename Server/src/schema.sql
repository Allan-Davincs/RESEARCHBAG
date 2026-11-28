CREATE TABLE IF NOT EXISTS researchers (
  id uuid PRIMARY KEY,
  email text NOT NULL UNIQUE,
  display_name text NOT NULL,
  bio text NOT NULL DEFAULT '',
  institution text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS projects (
  id uuid PRIMARY KEY,
  owner_id uuid NOT NULL REFERENCES researchers(id),
  title text NOT NULL,
  summary text NOT NULL,
  body text NOT NULL DEFAULT '',
  field text NOT NULL,
  revision integer NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'PRIVATE' CHECK (status IN ('PRIVATE', 'PUBLISHED')),
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS project_members (
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  researcher_id uuid NOT NULL REFERENCES researchers(id),
  role text NOT NULL CHECK (role IN ('OWNER', 'EDITOR', 'VIEWER')),
  approved_revision integer,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, researcher_id)
);
CREATE TABLE IF NOT EXISTS invitations (
  id uuid PRIMARY KEY,
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  email text NOT NULL,
  role text NOT NULL CHECK (role IN ('EDITOR', 'VIEWER')),
  invited_by uuid NOT NULL REFERENCES researchers(id),
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ACCEPTED')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS one_pending_invite_per_email ON invitations(project_id, lower(email)) WHERE status = 'PENDING';
CREATE TABLE IF NOT EXISTS project_revisions (
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  revision integer NOT NULL,
  title text NOT NULL,
  summary text NOT NULL,
  body text NOT NULL,
  field text NOT NULL,
  changed_by uuid NOT NULL REFERENCES researchers(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, revision)
);
CREATE INDEX IF NOT EXISTS published_projects_idx ON projects(published_at DESC) WHERE status = 'PUBLISHED';
CREATE INDEX IF NOT EXISTS project_members_researcher_idx ON project_members(researcher_id);
CREATE INDEX IF NOT EXISTS invitations_email_idx ON invitations(lower(email)) WHERE status = 'PENDING';

-- Supabase can expose public-schema tables through its Data API.
-- The NestJS API is the only application data path; no Data API policies are granted.
ALTER TABLE researchers ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_revisions ENABLE ROW LEVEL SECURITY;
