export type Researcher = {
  id: string;
  email: string;
  display_name: string;
  bio: string;
  institution: string | null;
};

export type Project = {
  id: string;
  owner_id: string;
  title: string;
  summary: string;
  body: string;
  field: string;
  status: 'PRIVATE' | 'PUBLISHED';
  revision: number;
  published_at?: string | null;
  updated_at?: string;
  role?: 'OWNER' | 'EDITOR' | 'VIEWER';
  members?: Array<{
    id: string;
    display_name: string;
    institution: string | null;
    role: 'OWNER' | 'EDITOR' | 'VIEWER';
    approved_revision?: number | null;
  }>;
};

export type Invitation = {
  id: string;
  project_id: string;
  role: 'EDITOR' | 'VIEWER';
  title: string;
  created_at: string;
};

export type PublicationSummary = Pick<Project, 'id' | 'title' | 'summary' | 'field'> & { published_at: string };
