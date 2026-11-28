'use client';

import Link from 'next/link';
import { ArrowUpRight, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ApiError, api } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import type { Researcher } from '@/lib/types';
import { ErrorState, LoadingState, EmptyState } from '@/components/State';

export default function ProfilePage() {
  const [profile, setProfile] = useState<Researcher | null>(null);
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [institution, setInstitution] = useState('');
  const [status, setStatus] = useState<'loading' | 'ready' | 'error' | 'signedout'>('loading');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { api<Researcher>('/researchers/me', {}, true).then(data => { setProfile(data); setName(data.display_name); setBio(data.bio); setInstitution(data.institution ?? ''); setStatus('ready'); }).catch(err => { if (err instanceof ApiError && err.status === 401) setStatus('signedout'); else { setError(err.message); setStatus('error'); } }); }, []);
  async function save(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    try { const data = await api<Researcher>('/researchers/me', { method: 'PATCH', body: JSON.stringify({ displayName: name, bio, institution: institution || null }) }, true); setProfile(data); setNotice('Your profile has been updated.'); }
    catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }
  async function signOut() { await supabase()?.auth.signOut(); window.location.href = '/'; }
  return <div className="page-shell"><div className="container profile-page"><div className="page-intro"><span className="section-index">YOUR RESEARCH IDENTITY</span><h1>Make your work<br /><em>recognizably yours.</em></h1><p>A simple profile to give your projects a person and a story.</p></div>{status === 'loading' ? <LoadingState /> : status === 'signedout' ? <EmptyState title="Sign in to build your profile" description="Your profile connects your name with the work you contribute to." href="/signin" action="Sign in" /> : status === 'error' ? <ErrorState message={error} /> : <div className="profile-grid"><aside className="profile-preview"><div className="profile-avatar"><UserRound size={38} /></div><span className="section-index light">RESEARCHER PROFILE</span><h2>{name || 'Your name'}</h2><p>{institution || 'Independent researcher'}</p><div className="profile-preview-rule" /><small>{bio || 'Your research story begins here.'}</small><Link href="/workspace" className="text-link">Your projects <ArrowUpRight size={17} /></Link></aside><form className="form-card form-stack" onSubmit={save}><div className="form-card-head"><h2>Profile details</h2><p>Tell collaborators and readers a little about yourself.</p></div><label>Display name<input required minLength={2} maxLength={100} value={name} onChange={event => setName(event.target.value)} /></label><label>Email address<input value={profile?.email || ''} readOnly aria-readonly="true" /><small>Your sign-in email is managed by Supabase.</small></label><label>Institution <small>Optional — independent researchers are welcome.</small><input maxLength={180} value={institution} onChange={event => setInstitution(event.target.value)} placeholder="University, lab, or organization" /></label><label>About you<textarea maxLength={2000} rows={6} value={bio} onChange={event => setBio(event.target.value)} placeholder="What questions are you interested in?" /></label>{error && <div className="form-alert error">{error}</div>}{notice && <div className="form-alert success">{notice}</div>}<div className="inline-actions"><button className="button button-primary" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button><button type="button" className="button button-outline" onClick={signOut}>Sign out</button></div></form></div>}</div></div>;
}
