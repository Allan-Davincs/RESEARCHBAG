'use client';

import Link from 'next/link';
import { ArrowUpRight, Clock3, FileText, Plus, UsersRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EmptyState, ErrorState, LoadingState } from '@/components/State';
import { ApiError, api } from '@/lib/api';
import type { Invitation, Project } from '@/lib/types';

export default function WorkspacePage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error' | 'signedout'>('loading');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  async function load() {
    try {
      const [own, pending] = await Promise.all([api<Project[]>('/projects/mine', {}, true), api<Invitation[]>('/projects/invitations/me', {}, true)]);
      setProjects(own); setInvitations(pending); setStatus('ready');
    } catch (err) { if (err instanceof ApiError && err.status === 401) setStatus('signedout'); else { setError((err as Error).message); setStatus('error'); } }
  }
  useEffect(() => { void load(); }, []);
  async function accept(id: string) {
    setBusy(id); setError('');
    try { await api(`/projects/invitations/${id}/accept`, { method: 'POST' }, true); await load(); }
    catch (err) { setError((err as Error).message); }
    finally { setBusy(null); }
  }
  return <div className="page-shell workspace-page"><div className="container"><div className="page-intro workspace-intro"><div><span className="section-index">YOUR RESEARCH SPACE</span><h1>Good work starts<br /><em>in progress.</em></h1><p>Keep your projects moving, with your team beside you.</p></div><Link href="/projects/new" className="button button-primary"><Plus size={18} /> New project</Link></div>{status === 'loading' ? <LoadingState /> : status === 'signedout' ? <EmptyState title="Your workspace is waiting" description="Sign in to see your projects and team invitations." href="/auth" action="Sign in" /> : status === 'error' ? <ErrorState message={error} /> : <><div className="workspace-stats"><div><span>{projects.length}</span><small>YOUR PROJECTS</small></div><div><span>{projects.filter(project => project.status === 'PRIVATE').length}</span><small>IN PROGRESS</small></div><div><span>{invitations.length}</span><small>INVITATIONS</small></div></div>{error && <div className="form-alert error">{error}</div>}{invitations.length > 0 && <section className="workspace-section"><div className="workspace-section-head"><div><span className="section-index">JOIN A TEAM</span><h2>Invitations</h2></div></div><div className="invitation-list">{invitations.map(item => <div className="invitation-row" key={item.id}><span className="list-icon"><UsersRound size={21} /></span><div><strong>{item.title}</strong><small>Invited as {item.role.toLowerCase()}</small></div><button className="button button-dark" type="button" disabled={busy === item.id} onClick={() => accept(item.id)}>{busy === item.id ? 'Joining…' : 'Join team'}</button></div>)}</div></section>}<section className="workspace-section"><div className="workspace-section-head"><div><span className="section-index">YOUR WORK</span><h2>Projects</h2></div><Link href="/projects/new" className="text-link">Create a project <ArrowUpRight size={17} /></Link></div>{projects.length === 0 ? <EmptyState title="No projects yet" description="Start with a question worth exploring. You can invite your team after creating a project." href="/projects/new" action="Start your first project" /> : <div className="project-list">{projects.map(project => <Link href={`/projects/${project.id}`} key={project.id} className="project-row"><span className="list-icon"><FileText size={21} /></span><div className="project-row-content"><div className="project-row-top"><h3>{project.title}</h3><span className={`status-pill ${project.status === 'PUBLISHED' ? 'published' : ''}`}>{project.status === 'PUBLISHED' ? 'Published' : 'Private'}</span></div><p>{project.summary}</p><div className="project-row-meta"><span>{project.field}</span><span><Clock3 size={14} /> Revision {project.revision}</span><span>{project.role?.toLowerCase()}</span></div></div><ArrowUpRight className="project-arrow" size={21} /></Link>)}</div>}</section></>}</div></div>;
}
