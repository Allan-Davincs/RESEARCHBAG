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
  country_code?: string | null;
  status: 'PRIVATE' | 'PUBLISHED';
  revision: number;
  published_at?: string | null;
  updated_at?: string;
  draft?: { title: string; summary: string; body: string; field: string; country_code: string | null; updated_at: string } | null;
  approvals?: Array<{ researcher_id: string; display_name: string; revision: number; approved_at: string }>;
  invitations?: Array<{ id: string; email: string; role: 'EDITOR' | 'VIEWER'; is_author: boolean; email_status: 'NOT_CONFIGURED' | 'SENT' | 'FAILED'; email_sent_at: string | null; created_at: string }>;
  role?: 'OWNER' | 'EDITOR' | 'VIEWER';
  members?: Array<{
    id: string;
    display_name: string;
    institution: string | null;
    role: 'OWNER' | 'EDITOR' | 'VIEWER';
    is_author: boolean;
    approved_revision?: number | null;
    approved_at?: string | null;
  }>;
};

export type Invitation = {
  id: string;
  project_id: string;
  role: 'EDITOR' | 'VIEWER';
  is_author?: boolean;
  title: string;
  created_at: string;
};

export type PublicationSummary = Pick<Project, 'id' | 'title' | 'summary' | 'field' | 'country_code'> & { published_at: string };
export type PublicationPage = { items: PublicationSummary[]; nextCursor: string | null };
