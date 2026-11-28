import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, BookOpenText, UsersRound } from 'lucide-react';
import { ResearchBody } from '@/components/ResearchBody';
import { CiteButton } from './cite-button';
import { ReportButton } from './report-button';
import type { Project } from '@/lib/types';
import './publication.css';

type Props = { params: Promise<{ id: string }> };
const apiBase = process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1';
const siteBase = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

async function getPublication(id: string): Promise<Project> {
  const response = await fetch(apiBase + '/publications/' + encodeURIComponent(id), { cache: 'no-store' });
  if (response.status === 404 || response.status === 400) notFound();
  if (!response.ok) throw new Error('The publication server is unavailable.');
  return response.json() as Promise<Project>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const project = await getPublication(id);
  const url = siteBase.replace(/\/$/, '') + '/publications/' + id;
  const authors = (project.members ?? []).filter(member => member.is_author).map(member => member.display_name);
  const date = project.published_at ? new Date(project.published_at).toISOString().slice(0, 10).replaceAll('-', '/') : undefined;
  return {
    title: project.title + ' | ResearchBag',
    description: project.summary,
    alternates: { canonical: url },
    openGraph: { title: project.title, description: project.summary, url, type: 'article', publishedTime: project.published_at ?? undefined },
    twitter: { card: 'summary_large_image', title: project.title, description: project.summary },
    other: {
      citation_title: project.title,
      citation_author: authors,
      ...(date ? { citation_publication_date: date } : {}),
    },
  };
}

export default async function PublicationPage({ params }: Props) {
  const { id } = await params;
  const project = await getPublication(id);
  const authors = (project.members ?? []).filter(member => member.is_author);
  const url = siteBase.replace(/\/$/, '') + '/publications/' + id;
  const year = project.published_at ? new Date(project.published_at).getFullYear() : new Date().getFullYear();
  const citation = authors.map(member => member.display_name).join(', ') + ' (' + year + '). ' + project.title + '. ResearchBag. ' + url;
  return <div className="page-shell"><div className="container reading-container">
    <Link className="back-link" href="/explore"><ArrowLeft size={17} /> Back to explore</Link>
    <article className="reading-layout"><div className="reading-main">
      <span className="pub-field">{project.field}{project.country_code ? ' · ' + project.country_code : ''}</span>
      <h1>{project.title}</h1>
      <p className="reading-summary">{project.summary}</p>
      <div className="publication-authors"><strong>Authors</strong><span>{authors.map(member => member.display_name + (member.institution ? ' · ' + member.institution : ' · Independent researcher')).join('; ')}</span></div>
      <div className="reading-meta"><BookOpenText size={17} /> Published research project {project.published_at && <>· {new Date(project.published_at).toLocaleDateString()}</>}</div>
      <div className="publication-actions"><span className="publication-approval-badge">Contributor approved · Not peer reviewed</span><CiteButton citation={citation} /></div>
      <ResearchBody content={project.body} />
    </div><aside className="reading-aside"><span className="aside-icon"><UsersRound size={22} /></span><h2>Contributors</h2><p>The people behind this work.</p>
      <div className="contributor-list">{project.members?.map(member => <div className="contributor" key={member.id}><span className="contributor-avatar">{member.display_name[0]?.toUpperCase()}</span><div><strong>{member.display_name}</strong><small>{member.institution || 'Independent researcher'} · {member.role.toLowerCase()}</small></div></div>)}</div>
      <div className="aside-note">This team approved the shared revision. ResearchBag publication does not imply peer review or institutional endorsement.</div>
      <ReportButton id={id} />
    </aside></article>
  </div></div>;
}
