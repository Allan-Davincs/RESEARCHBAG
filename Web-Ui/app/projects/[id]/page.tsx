'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, Check, Clock3, Globe2, LockKeyhole, Save, Send, UsersRound } from 'lucide-react';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ErrorState, LoadingState } from '@/components/State';
import { api } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import type { Project } from '@/lib/types';

type Revision = { revision: number; changed_by: string; created_at: string };

export default function ProjectPage() {
  const params = useParams<{ id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [userId, setUserId] = useState('');
  const [draft, setDraft] = useState({ title: '', summary: '', field: '', body: '' });
  const [editing, setEditing] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'EDITOR' | 'VIEWER'>('EDITOR');
  const [busy, setBusy] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  async function load() {
    const [data, history] = await Promise.all([api<Project>(`/projects/${params.id}`, {}, true), api<Revision[]>(`/projects/${params.id}/revisions`, {}, true)]);
    setProject(data); setRevisions(history);
    setDraft({ title: data.title, summary: data.summary, field: data.field, body: data.body });
    const { data: auth } = await supabase()?.auth.getUser() ?? { data: { user: null } };
    setUserId(auth.user?.id ?? '');
  }
  useEffect(() => { load().catch(err => setError(err.message)); }, [params.id]);
  async function run(action: () => Promise<unknown>, key: string, success: string) {
    setBusy(key); setError(''); setNotice('');
    try { await action(); await load(); setNotice(success); if (key === 'save') setEditing(false); }
    catch (err) { setError((err as Error).message); }
    finally { setBusy(''); }
  }
  if (!project) return <div className="page-shell"><div className="container narrow"><Link className="back-link" href="/workspace"><ArrowLeft size={17} /> Back to workspace</Link>{error ? <ErrorState message={error} /> : <LoadingState label="Opening your project…" />}</div></div>;
  const me = project.members?.find(member => member.id === userId);
  const canEdit = project.status === 'PRIVATE' && (me?.role === 'OWNER' || me?.role === 'EDITOR');
  const isOwner = project.owner_id === userId;
  const pending = project.members?.filter(member => member.approved_revision !== project.revision).length ?? 0;
  return <div className="page-shell project-detail"><div className="container"><Link className="back-link" href="/workspace"><ArrowLeft size={17} /> Back to workspace</Link><div className="project-detail-header"><div><span className="section-index">{project.field.toUpperCase()}</span><h1>{project.title}</h1><p>{project.summary}</p><div className="detail-meta"><span className={`status-pill ${project.status === 'PUBLISHED' ? 'published' : ''}`}>{project.status === 'PUBLISHED' ? <Globe2 size={14} /> : <LockKeyhole size={14} />}{project.status === 'PUBLISHED' ? 'Published' : 'Private workspace'}</span><span><Clock3 size={15} /> Revision {project.revision}</span></div></div>{project.status === 'PUBLISHED' && <Link className="button button-dark" href={`/publications/${project.id}`}>View public page <ArrowUpRight size={18} /></Link>}</div>{notice && <div className="form-alert success">{notice}</div>}{error && <div className="form-alert error">{error}</div>}<div className="detail-grid"><div className="detail-main"><section className="detail-card"><div className="detail-card-head"><div><span className="section-index">THE WORK</span><h2>Project content</h2></div>{canEdit && !editing && <button type="button" className="button button-outline" onClick={() => setEditing(true)}>Edit project</button>}</div>{editing ? <form className="form-stack" onSubmit={event => { event.preventDefault(); void run(() => api(`/projects/${project.id}`, { method: 'PATCH', body: JSON.stringify(draft) }, true), 'save', 'Revision saved. Your team will need to approve this version before publishing.'); }}><label>Title<input required minLength={3} maxLength={180} value={draft.title} onChange={event => setDraft({ ...draft, title: event.target.value })} /></label><label>Field<input required minLength={2} maxLength={100} value={draft.field} onChange={event => setDraft({ ...draft, field: event.target.value })} /></label><label>Summary<textarea required minLength={20} maxLength={2000} rows={4} value={draft.summary} onChange={event => setDraft({ ...draft, summary: event.target.value })} /></label><label>Content<textarea maxLength={100000} rows={14} value={draft.body} onChange={event => setDraft({ ...draft, body: event.target.value })} placeholder="Describe your question, method, findings, and next steps…" /></label><div className="inline-actions"><button className="button button-primary" disabled={busy === 'save'}><Save size={17} /> {busy === 'save' ? 'Saving…' : 'Save revision'}</button><button className="button button-outline" type="button" onClick={() => { setEditing(false); setDraft({ title: project.title, summary: project.summary, field: project.field, body: project.body }); }}>Cancel</button></div></form> : project.body.trim() ? <div className="project-body">{project.body.split(/\n\n+/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div> : <p className="muted">No project content yet. Add the question, approach, or findings your team is developing.</p>}</section><section className="detail-card"><div className="detail-card-head"><div><span className="section-index">THE TRAIL</span><h2>Revision history</h2></div></div><div className="revision-list">{revisions.map(item => <div key={item.revision}><span className="revision-dot" /><strong>Revision {item.revision}</strong><small>{new Date(item.created_at).toLocaleString()}</small></div>)}</div></section></div><aside className="detail-side"><section className="detail-card"><span className="aside-icon"><UsersRound size={21} /></span><h2>Team</h2><p className="muted">Everyone can review the current version before it goes public.</p><div className="member-list">{project.members?.map(member => <div className="member-row" key={member.id}><span className="contributor-avatar">{member.display_name[0]?.toUpperCase()}</span><div><strong>{member.display_name}</strong><small>{member.role.toLowerCase()}</small></div>{member.approved_revision === project.revision && <Check className="approved-icon" size={17} aria-label="Approved" />}</div>)}</div>{project.status === 'PRIVATE' && <><div className="approval-note">{pending === 0 ? 'Everyone has approved this revision.' : `${pending} ${pending === 1 ? 'person still needs' : 'people still need'} to approve revision ${project.revision}.`}</div>{me && me.approved_revision !== project.revision && <button type="button" className="button button-outline full" disabled={!!busy} onClick={() => run(() => api(`/projects/${project.id}/approve`, { method: 'POST' }, true), 'approve', 'You approved the current revision.')}>Approve this revision</button>}{isOwner && <button type="button" className="button button-primary full" disabled={!!busy || pending > 0 || !project.body.trim()} onClick={() => run(() => api(`/projects/${project.id}/publish`, { method: 'POST' }, true), 'publish', 'Your project is now public.')}>Publish project <ArrowUpRight size={17} /></button>}</>}</section>{isOwner && project.status === 'PRIVATE' && <section className="detail-card"><span className="section-index">GROW THE TEAM</span><h2>Invite a contributor</h2><p className="muted">Invite someone by the email they use to sign in.</p><form className="form-stack compact" onSubmit={event => { event.preventDefault(); void run(() => api(`/projects/${project.id}/invitations`, { method: 'POST', body: JSON.stringify({ email: inviteEmail, role: inviteRole }) }, true), 'invite', 'Invitation created. Share it with your teammate so they can accept from their workspace.').then(() => setInviteEmail('')); }}><label>Email<input type="email" required value={inviteEmail} onChange={event => setInviteEmail(event.target.value)} placeholder="teammate@example.com" /></label><label>Role<select value={inviteRole} onChange={event => setInviteRole(event.target.value as 'EDITOR' | 'VIEWER')}><option value="EDITOR">Editor</option><option value="VIEWER">Viewer</option></select></label><button className="button button-dark full" disabled={!!busy}><Send size={16} /> Create invitation</button></form></section>}</aside></div></div></div>;
}
