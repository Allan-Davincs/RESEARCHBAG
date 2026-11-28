'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, LockKeyhole } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/api';
import type { Project } from '@/lib/types';

export default function NewProjectPage() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [field, setField] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setError(''); setBusy(true);
    try { const project = await api<Project>('/projects', { method: 'POST', body: JSON.stringify({ title, summary, field, body }) }, true); router.push(`/projects/${project.id}`); }
    catch (err) { setError((err as Error).message); setBusy(false); }
  }
  return <div className="page-shell"><div className="container form-page"><Link className="back-link" href="/workspace"><ArrowLeft size={17} /> Back to workspace</Link><div className="form-page-header"><span className="section-index">A NEW LINE OF INQUIRY</span><h1>Start with a <em>question.</em></h1><p>Give your project a clear beginning. You can edit every part while it&apos;s private.</p></div><div className="form-layout"><form className="form-card form-stack" onSubmit={submit}><label>Project title <small>What are you working on?</small><input required minLength={3} maxLength={180} value={title} onChange={event => setTitle(event.target.value)} placeholder="e.g. Affordable soil monitoring for small farms" /></label><label>Field or discipline <small>Help people understand where your work sits.</small><input required minLength={2} maxLength={100} value={field} onChange={event => setField(event.target.value)} placeholder="e.g. Agriculture and engineering" /></label><label>Short summary <small>A few sentences about the problem and your approach.</small><textarea required minLength={20} maxLength={2000} rows={4} value={summary} onChange={event => setSummary(event.target.value)} placeholder="Our team is exploring…" /></label><label>Working notes <small>Optional for now. Add the readable project body before publishing.</small><textarea maxLength={100000} rows={8} value={body} onChange={event => setBody(event.target.value)} placeholder="What question are you trying to answer?" /></label>{error && <div className="form-alert error">{error}</div>}<button className="button button-primary" disabled={busy}>{busy ? 'Creating…' : 'Create private project'} <ArrowUpRight size={18} /></button></form><aside className="form-aside"><span className="aside-icon"><LockKeyhole size={22} /></span><h2>A space to work first.</h2><p>Your project begins privately. After creating it, you can invite collaborators, revise the work, and ask everyone to approve before sharing it publicly.</p><div className="aside-note">Creating a project does not publish it.</div></aside></div></div></div>;
}
