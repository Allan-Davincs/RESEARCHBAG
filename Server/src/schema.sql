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
  country_code char(2),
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
  is_author boolean NOT NULL DEFAULT false,
  approved_revision integer,
  approved_at timestamptz,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, researcher_id)
);
CREATE TABLE IF NOT EXISTS invitations (
  id uuid PRIMARY KEY,
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  email text NOT NULL,
  role text NOT NULL CHECK (role IN ('EDITOR', 'VIEWER')),
  is_author boolean NOT NULL DEFAULT false,
  invited_by uuid NOT NULL REFERENCES researchers(id),
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ACCEPTED')),
  email_status text NOT NULL DEFAULT 'NOT_CONFIGURED' CHECK (email_status IN ('NOT_CONFIGURED', 'SENT', 'FAILED')),
  email_sent_at timestamptz,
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
  country_code char(2),
  changed_by uuid NOT NULL REFERENCES researchers(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, revision)
);
CREATE INDEX IF NOT EXISTS published_projects_idx ON projects(published_at DESC) WHERE status = 'PUBLISHED';
ALTER TABLE projects ADD COLUMN IF NOT EXISTS country_code char(2);
ALTER TABLE project_members ADD COLUMN IF NOT EXISTS approved_at timestamptz;
ALTER TABLE project_members ADD COLUMN IF NOT EXISTS is_author boolean NOT NULL DEFAULT false;
ALTER TABLE invitations ADD COLUMN IF NOT EXISTS is_author boolean NOT NULL DEFAULT false;
ALTER TABLE invitations ADD COLUMN IF NOT EXISTS email_status text NOT NULL DEFAULT 'NOT_CONFIGURED';
ALTER TABLE invitations ADD COLUMN IF NOT EXISTS email_sent_at timestamptz;
UPDATE project_members SET is_author=true WHERE role='OWNER' AND is_author=false;
ALTER TABLE project_revisions ADD COLUMN IF NOT EXISTS country_code char(2);
CREATE TABLE IF NOT EXISTS project_drafts (
  project_id uuid PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,
  title text NOT NULL,
  summary text NOT NULL,
  body text NOT NULL DEFAULT '',
  field text NOT NULL,
  country_code char(2),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS project_approvals (
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  researcher_id uuid NOT NULL REFERENCES researchers(id),
  revision integer NOT NULL,
  approved_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id,researcher_id,revision)
);
CREATE TABLE IF NOT EXISTS publication_reports (
  id uuid PRIMARY KEY,
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  reporter_id uuid NOT NULL REFERENCES researchers(id),
  reason text NOT NULL CHECK (reason IN ('INACCURATE', 'PLAGIARISM', 'HARMFUL', 'OTHER')),
  details text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'REVIEWED')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, reporter_id)
);
INSERT INTO project_drafts (project_id,title,summary,body,field,country_code)
SELECT p.id,p.title,p.summary,p.body,p.field,p.country_code FROM projects p
WHERE p.status='PRIVATE' ON CONFLICT (project_id) DO NOTHING;
CREATE INDEX IF NOT EXISTS published_projects_search_idx ON projects USING gin
  (to_tsvector('simple', coalesce(title,'') || ' ' || coalesce(summary,'') || ' ' || coalesce(body,'')))
  WHERE status='PUBLISHED';
CREATE INDEX IF NOT EXISTS published_projects_field_idx ON projects (lower(field)) WHERE status='PUBLISHED';
CREATE INDEX IF NOT EXISTS published_projects_country_idx ON projects (country_code) WHERE status='PUBLISHED';
CREATE INDEX IF NOT EXISTS project_members_researcher_idx ON project_members(researcher_id);
CREATE INDEX IF NOT EXISTS invitations_email_idx ON invitations(lower(email)) WHERE status = 'PENDING';

-- Supabase can expose public-schema tables through its Data API.
-- The NestJS API is the only application data path; no Data API policies are granted.
ALTER TABLE researchers ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE publication_reports ENABLE ROW LEVEL SECURITY;
