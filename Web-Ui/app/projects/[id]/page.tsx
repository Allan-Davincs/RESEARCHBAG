'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, Check, ClipboardCopy, Clock3, FileText, Globe2, LockKeyhole, Save, Send, UsersRound } from 'lucide-react';
import { useParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ErrorState, LoadingState } from '@/components/State';
import { ResearchBody } from '@/components/ResearchBody';
import { api } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import type { Project } from '@/lib/types';
import { projectInput, invitationInput } from '@researchbag/shared';
import './project.css';

type Revision = { revision: number; changed_by: string; created_at: string };
type Draft = { title: string; summary: string; field: string; body: string; country_code: string | null };
type InvitationResult = { delivery: 'SENT' | 'FAILED' | 'NOT_CONFIGURED'; email: string };

export default function ProjectPage() {
  const params = useParams<{ id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [userId, setUserId] = useState('');
  const [draft, setDraft] = useState<Draft>({ title: '', summary: '', field: '', body: '', country_code: null });
  const draftRef = useRef(draft);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const [dirty, setDirty] = useState(false);
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'local' | 'idle'>('idle');
  const [preview, setPreview] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'EDITOR' | 'VIEWER'>('EDITOR');
  const [inviteAuthor, setInviteAuthor] = useState(false);
  const [busy, setBusy] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const storageKey = 'researchbag-draft-' + params.id;

  async function load() {
    const [data, history] = await Promise.all([
      api<Project>('/projects/' + params.id, {}, true),
      api<Revision[]>('/projects/' + params.id + '/revisions', {}, true),
    ]);
    setProject(data);
    setRevisions(history);
    const serverDraft = data.draft ?? data;
    const next: Draft = { title: serverDraft.title, summary: serverDraft.summary, field: serverDraft.field, body: serverDraft.body, country_code: serverDraft.country_code ?? null };
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as { draft: Draft; at: number } | null;
      if (saved && saved.at > Date.parse(data.draft?.updated_at ?? data.updated_at ?? '1970-01-01')) {
        draftRef.current = saved.draft; setDraft(saved.draft); setDirty(true); setSaveState('local');
      } else { draftRef.current = next; setDraft(next); setDirty(false); setSaveState('saved'); }
    } catch { draftRef.current = next; setDraft(next); setDirty(false); setSaveState('saved'); }
    const { data: auth } = await supabase()?.auth.getUser() ?? { data: { user: null } };
    setUserId(auth.user?.id ?? '');
  }

  useEffect(() => { void load().catch(err => setError(err.message)); }, [params.id]);

  function change(value: Partial<Draft>) {
    const next = { ...draftRef.current, ...value };
    draftRef.current = next;
    setDraft(next);
    setDirty(true);
    setSaveState('local');
  }

  useEffect(() => {
    if (!dirty || !project || project.status !== 'PRIVATE') return;
    localStorage.setItem(storageKey, JSON.stringify({ draft, at: Date.now() }));
    if (draft.title.trim().length < 3 || draft.field.trim().length < 2 || draft.summary.trim().length < 20) return;
    const timer = window.setTimeout(() => { void saveDraft(false); }, 1400);
    return () => window.clearTimeout(timer);
  }, [draft, dirty, project?.id]);

  async function saveDraft(showNotice = true) {
    const snapshot = draftRef.current;
    const checked = projectInput.safeParse({ title: snapshot.title, summary: snapshot.summary, field: snapshot.field, body: snapshot.body, countryCode: snapshot.country_code });
    if (!checked.success) { setError(checked.error.issues[0]?.message ?? 'Check the draft fields.'); return false; }
    setSaveState('saving');
    try {
      const pending = saveQueue.current.catch(() => {}).then(() => api('/projects/' + params.id, { method: 'PATCH', body: JSON.stringify(checked.data) }, true));
      saveQueue.current = pending.then(() => {}, () => {});
      await pending;
      if (draftRef.current === snapshot) {
        setDirty(false);
        setSaveState('saved');
        localStorage.removeItem(storageKey);
      }
      if (showNotice) setNotice('Private draft saved.');
      return true;
    } catch (err) {
      setSaveState('local');
      setError((err as Error).message + ' Your changes remain on this device.');
      return false;
    }
  }

  async function submitRevision() {
    if (!project) return;
    setBusy('submit'); setError(''); setNotice('');
    try {
      if (dirty && !await saveDraft(false)) return;
      await api('/projects/' + project.id + '/submit', { method: 'POST' }, true);
      await load();
      setNotice('Revision submitted. Every current team member must approve this version.');
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(''); }
  }

  async function run(action: () => Promise<unknown>, key: string, success: string) {
    setBusy(key); setError(''); setNotice('');
    try { await action(); await load(); setNotice(success); return true; }
    catch (err) { setError((err as Error).message); return false; }
    finally { setBusy(''); }
  }

  async function invite(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = inviteEmail.trim();
    const checked = invitationInput.safeParse({ email, role: inviteRole, isAuthor: inviteAuthor });
    if (!checked.success) { setError(checked.error.issues[0]?.message ?? 'Check the invitation.'); return; }
    setBusy('invite'); setError(''); setNotice('');
    try {
      const result = await api<InvitationResult>('/projects/' + params.id + '/invitations', {
        method: 'POST', body: JSON.stringify(checked.data),
      }, true);
      await load();
      setInviteEmail('');
      setNotice(result.delivery === 'SENT' ? 'Invitation email sent to ' + email + '. They can join after signing in with that address.'
        : result.delivery === 'FAILED' ? 'Invitation created, but email delivery failed. Retry below or share the BagBox link with ' + email + '.'
        : 'Invitation created, but SMTP is not configured. Share the BagBox link with ' + email + '.');
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(''); }
  }

  async function resend(invitation: NonNullable<Project['invitations']>[number]) {
    setBusy('resend:' + invitation.id); setError(''); setNotice('');
    try {
      const result = await api<InvitationResult>('/projects/' + params.id + '/invitations/' + invitation.id + '/resend', { method: 'POST' }, true);
      await load();
      setNotice(result.delivery === 'SENT' ? 'Invitation email sent to ' + invitation.email + '.'
        : result.delivery === 'FAILED' ? 'Email delivery failed again. Share the BagBox link or check SMTP settings.'
        : 'SMTP is not configured yet. Share the BagBox link or add your SMTP details.');
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(''); }
  }

  if (!project) return <div className="page-shell"><div className="container narrow"><Link className="back-link" href="/workspace"><ArrowLeft size={17} /> Back to BagBox</Link>{error ? <ErrorState message={error} /> : <LoadingState label="Opening your project…" />}</div></div>;
  const me = project.members?.find(member => member.id === userId);
  const canEdit = project.status === 'PRIVATE' && (me?.role === 'OWNER' || me?.role === 'EDITOR');
  const isOwner = project.owner_id === userId;
  const members = project.members ?? [];
  const approved = members.filter(member => member.approved_revision === project.revision && project.revision > 0).length;
  const pending = members.length - approved;
  const stage = project.status === 'PUBLISHED' ? 3 : project.revision === 0 ? 0 : pending === 0 ? 2 : 1;
  const stages = ['Draft', 'In review', 'Approved', 'Published'];
  const submittedBody = project.revision > 0 ? project.body : '';
  const hasChanges = project.revision === 0 || draft.title !== project.title || draft.summary !== project.summary ||
    draft.field !== project.field || draft.body !== project.body || draft.country_code !== (project.country_code ?? null);

  return <div className="page-shell project-detail"><div className="container">
    <Link className="back-link" href="/workspace"><ArrowLeft size={17} /> Back to BagBox</Link>
    <div className="project-detail-header"><div><span className="section-index">{project.field.toUpperCase()}</span><h1>{project.revision ? project.title : draft.title}</h1><p>{project.revision ? project.summary : draft.summary}</p><div className="detail-meta"><span className={'status-pill ' + (project.status === 'PUBLISHED' ? 'published' : '')}>{project.status === 'PUBLISHED' ? <Globe2 size={14} /> : <LockKeyhole size={14} />}{project.status === 'PUBLISHED' ? 'Published' : 'Private workspace'}</span><span><Clock3 size={15} /> Revision {project.revision}</span></div></div>{project.status === 'PUBLISHED' && <Link className="button button-dark" href={'/publications/' + project.id}>View public page <ArrowUpRight size={18} /></Link>}</div>
    <section className="review-progress" aria-label="Publication progress"><div className="review-steps">{stages.map((name, index) => <div key={name} className={'review-step ' + (index <= stage ? 'complete' : '')}><span>{index < stage ? <Check size={15} /> : index + 1}</span><strong>{name}</strong></div>)}</div><p>{project.revision === 0 ? 'Submit your first revision when the Markdown draft is ready.' : project.status === 'PUBLISHED' ? 'This approved revision is public.' : approved + ' of ' + members.length + ' co-authors approved revision ' + project.revision + '.'}</p></section>
    {notice && <div className="form-alert success" role="status">{notice}</div>}
    {error && <div className="form-alert error" role="alert">{error}</div>}
    <div className="detail-grid"><div className="detail-main">
      {canEdit && <section className="detail-card"><div className="detail-card-head"><div><span className="section-index">PRIVATE DRAFT</span><h2>Markdown editor</h2></div><button className="button button-outline" type="button" onClick={() => setPreview(value => !value)}>{preview ? 'Edit' : 'Preview'}</button></div><p className="muted">Draft changes save automatically when fields are valid. A copy stays on this device if the connection drops.</p>
        {preview ? <ResearchBody content={draft.body} /> : <div className="form-stack"><label>Title<input minLength={3} maxLength={180} value={draft.title} onChange={event => change({ title: event.target.value })} /></label><label>Field<input minLength={2} maxLength={100} value={draft.field} onChange={event => change({ field: event.target.value })} /></label><label>Research country<input pattern="[A-Z]{2}" maxLength={2} value={draft.country_code ?? ''} onChange={event => change({ country_code: event.target.value.toUpperCase() || null })} placeholder="e.g. KE" /></label><label>Summary<textarea minLength={20} maxLength={2000} rows={4} value={draft.summary} onChange={event => change({ summary: event.target.value })} /></label><label>Markdown content<textarea maxLength={100000} rows={16} value={draft.body} onChange={event => change({ body: event.target.value })} placeholder="## Question, method, and findings" /></label></div>}
        <p className="draft-status" role="status">{saveState === 'saving' ? 'Saving draft…' : saveState === 'local' ? 'Changes saved on this device; server save pending.' : 'Draft saved.'}</p>
        <div className="inline-actions"><button className="button button-outline" type="button" disabled={!!busy} onClick={() => { void saveDraft(); }}><Save size={17} /> Save draft</button><button className="button button-primary" type="button" disabled={!!busy || saveState === 'saving' || !hasChanges || draft.title.trim().length < 3 || draft.summary.trim().length < 20 || !draft.body.trim()} onClick={submitRevision}><Send size={17} /> {busy === 'submit' ? 'Submitting…' : 'Submit for approval'}</button></div>
        {project.revision > 0 && hasChanges && <p className="approval-warning">Submitting these changes creates a new revision. Existing approvals will not count for it.</p>}
      </section>}
      {project.revision > 0 && <section className="detail-card"><div className="detail-card-head"><div><span className="section-index">SUBMITTED VERSION</span><h2>Revision {project.revision}</h2></div></div><ResearchBody content={submittedBody} /></section>}
      <section className="detail-card"><div className="detail-card-head"><div><span className="section-index">HISTORY</span><h2>Revisions and approvals</h2></div></div><div className="revision-list">{revisions.length ? revisions.map(item => <div key={item.revision}><span className="revision-dot" /><strong>Revision {item.revision}</strong><small>{new Date(item.created_at).toLocaleString()}</small></div>) : <p className="muted">No revision has been submitted yet.</p>}</div>{project.approvals?.map(item => <p className="approval-history" key={item.researcher_id + item.revision}><Check size={15} /> {item.display_name} approved revision {item.revision} on {new Date(item.approved_at).toLocaleString()}</p>)}</section>
    </div><aside className="detail-side">
      <section className="detail-card"><span className="aside-icon"><UsersRound size={21} /></span><h2>Team</h2><p className="muted">Each member approves the submitted revision before publication.</p><div className="member-list">{members.map(member => <div className="member-row" key={member.id}><span className="contributor-avatar">{member.display_name[0]?.toUpperCase()}</span><div><strong>{member.display_name}</strong><small>{member.role.toLowerCase()}{member.is_author ? ' · author' : ''}{member.approved_revision === project.revision && project.revision > 0 ? ' · approved' : ' · awaiting approval'}</small></div>{member.approved_revision === project.revision && project.revision > 0 && <Check className="approved-icon" size={17} aria-label="Approved" />}</div>)}</div>{project.status === 'PRIVATE' && <><div className="approval-note">{project.revision === 0 ? 'Submit a revision to start review.' : pending === 0 ? 'Everyone has approved this revision.' : pending + ' member' + (pending === 1 ? '' : 's') + ' still need to approve.'}</div>{me && project.revision > 0 && me.approved_revision !== project.revision && <button className="button button-outline full" type="button" disabled={!!busy} onClick={() => { void run(() => api('/projects/' + project.id + '/approve', { method: 'POST' }, true), 'approve', 'You approved this revision.'); }}>Approve revision {project.revision}</button>}{isOwner && <button className="button button-primary full" type="button" disabled={!!busy || project.revision === 0 || pending > 0 || !project.body.trim()} onClick={() => { void run(() => api('/projects/' + project.id + '/publish', { method: 'POST' }, true), 'publish', 'The approved revision is now public.'); }}>Publish approved revision <ArrowUpRight size={17} /></button>}</>}</section>
      {isOwner && project.status === 'PRIVATE' && <section className="detail-card">
        <span className="section-index">GROW THE TEAM</span><h2>Invite a contributor</h2>
        <p className="muted">Use the exact email they will sign in with. SMTP sends an email when configured; you can also share the BagBox link.</p>
        <form className="form-stack compact" onSubmit={event => { void invite(event); }}>
          <label>Email<input type="email" required value={inviteEmail} onChange={event => setInviteEmail(event.target.value)} placeholder="teammate@example.com" /></label>
          <label>Role<select value={inviteRole} onChange={event => setInviteRole(event.target.value as 'EDITOR' | 'VIEWER')}><option value="EDITOR">Editor</option><option value="VIEWER">Viewer</option></select></label>
          <label className="invite-author"><input type="checkbox" checked={inviteAuthor} onChange={event => setInviteAuthor(event.target.checked)} /> List this person as an author on the public page</label>
          <button className="button button-dark full" disabled={!!busy}><Send size={16} /> {busy === 'invite' ? 'Creating…' : 'Create invitation'}</button>
        </form>
        {(project.invitations?.length ?? 0) > 0 && <div className="pending-invitations"><h3>Pending invitations</h3>{project.invitations?.map(item => <div className="pending-invitation" key={item.id}>
          <div><strong>{item.email}</strong><small>{item.email_status === 'SENT' ? 'Email sent' : item.email_status === 'FAILED' ? 'Email failed' : 'Not emailed yet'} · {item.role.toLowerCase()}</small></div>
          <button type="button" disabled={!!busy} onClick={() => { void resend(item); }}>{busy === 'resend:' + item.id ? 'Sending…' : 'Resend email'}</button>
          <button type="button" onClick={() => { void navigator.clipboard.writeText(window.location.origin + '/workspace').then(() => setNotice('BagBox link copied. They must sign in with ' + item.email + '.')).catch(() => setError('Could not copy the link. Share the workspace URL manually.')); }}><ClipboardCopy size={15} /> Copy link</button>
        </div>)}</div>}
      </section>}
    </aside></div>
  </div></div>;
}
