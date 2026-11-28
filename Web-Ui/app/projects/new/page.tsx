'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, LockKeyhole } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { api } from '@/lib/api';
import type { Project } from '@/lib/types';
import { projectInput } from '@researchbag/shared';

export default function NewProjectPage() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [field, setField] = useState('');
  const [countryCode, setCountryCode] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const checked = projectInput.safeParse({ title, summary, field, body, countryCode: countryCode || null });
    if (!checked.success) { setError(checked.error.issues[0]?.message ?? 'Check the project fields.'); return; }
    setBusy(true);
    try {
      const project = await api<Project>('/projects', {
        method: 'POST',
        body: JSON.stringify(checked.data),
      }, true);
      router.push('/projects/' + project.id);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return <div className="page-shell"><div className="container form-page">
    <Link className="back-link" href="/workspace"><ArrowLeft size={17} /> Back to BagBox</Link>
    <div className="form-page-header"><span className="section-index">NEW RESEARCH PROJECT</span><h1>Start your <em>project.</em></h1><p>Build a private Markdown draft. Submit a revision when it is ready for your team to approve.</p></div>
    <div className="form-layout">
      <form className="form-card form-stack" onSubmit={submit}>
        <label>Project title <small>What are you working on?</small><input required minLength={3} maxLength={180} value={title} onChange={event => setTitle(event.target.value)} placeholder="e.g. Affordable soil monitoring for small farms" /></label>
        <label>Field or discipline<input required minLength={2} maxLength={100} value={field} onChange={event => setField(event.target.value)} placeholder="e.g. Agriculture" /></label>
        <label>Research country <small>Optional two-letter country code for where this research takes place.</small><input pattern="[A-Z]{2}" maxLength={2} value={countryCode} onChange={event => setCountryCode(event.target.value.toUpperCase())} placeholder="e.g. KE" /></label>
        <label>Short summary <small>Describe the problem and approach in at least 20 characters.</small><textarea required minLength={20} maxLength={2000} rows={4} value={summary} onChange={event => setSummary(event.target.value)} /></label>
        <label>Markdown draft <small>Optional now. Add readable content before submitting for approval.</small><textarea maxLength={100000} rows={8} value={body} onChange={event => setBody(event.target.value)} placeholder="## Question&#10;## Method&#10;## Findings" /></label>
        {error && <div className="form-alert error" role="alert">{error}</div>}
        <button className="button button-primary" disabled={busy}>{busy ? 'Creating…' : 'Create private draft'} <ArrowUpRight size={18} /></button>
      </form>
      <aside className="form-aside"><span className="aside-icon"><LockKeyhole size={22} /></span><h2>Private until you publish.</h2><p>Creating a draft does not request approval or publish anything. You can invite collaborators and submit a revision later.</p></aside>
    </div>
  </div></div>;
}
