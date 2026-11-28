'use client';

import Link from 'next/link';
import { ArrowLeft, BookOpenText, UsersRound } from 'lucide-react';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ErrorState, LoadingState } from '@/components/State';
import { api } from '@/lib/api';
import type { Project } from '@/lib/types';

export default function PublicationPage() {
  const params = useParams<{ id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { api<Project>(`/publications/${params.id}`).then(setProject).catch(err => setError(err.message)); }, [params.id]);
  return <div className="page-shell"><div className="container reading-container"><Link className="back-link" href="/explore"><ArrowLeft size={17} /> Back to explore</Link>{error ? <ErrorState message={error} /> : !project ? <LoadingState label="Opening publication…" /> : <article className="reading-layout"><div className="reading-main"><span className="pub-field">{project.field}</span><h1>{project.title}</h1><p className="reading-summary">{project.summary}</p><div className="reading-meta"><BookOpenText size={17} /> Published research project {project.published_at && <>· {new Date(project.published_at).toLocaleDateString()}</>}</div><div className="reading-body">{project.body.split(/\n\n+/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div></div><aside className="reading-aside"><span className="aside-icon"><UsersRound size={22} /></span><h2>Contributors</h2><p>The people behind this work.</p><div className="contributor-list">{project.members?.map(member => <div className="contributor" key={member.id}><span className="contributor-avatar">{member.display_name[0]?.toUpperCase()}</span><div><strong>{member.display_name}</strong><small>{member.institution || 'Independent researcher'} · {member.role.toLowerCase()}</small></div></div>)}</div><div className="aside-note">ResearchBag publication means this team shared its work. It does not imply peer review or institutional endorsement.</div></aside></article>}</div></div>;
}
