'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowUpRight, LockKeyhole, UsersRound } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const configured = !!supabase();
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setError(''); setMessage('');
    const client = supabase();
    if (!client) { setError('Supabase is not configured. Add your project URL and publishable key to .env.local.'); return; }
    setBusy(true);
    const result = mode === 'signup' ? await client.auth.signUp({ email, password }) : await client.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (result.error) { setError(result.error.message); return; }
    if (mode === 'signup' && !result.data.session) { setMessage('Check your email to confirm your account, then sign in.'); return; }
    router.push('/workspace'); router.refresh();
  }
  return <div className="auth-layout"><div className="auth-art"><span className="section-index light">A SPACE TO THINK TOGETHER</span><h1>Every discovery<br />starts <em>somewhere.</em></h1><p>Make space for the questions you want to pursue — and the people you want beside you.</p><div className="auth-art-features"><span><LockKeyhole size={19} /> Private until you publish</span><span><UsersRound size={19} /> Built for teams</span></div></div><div className="auth-panel"><div className="auth-form-wrap"><span className="section-index">WELCOME TO RESEARCHBAG</span><h2>{mode === 'signin' ? 'Good to have you back.' : 'Start something meaningful.'}</h2><p>{mode === 'signin' ? 'Sign in to continue your research.' : 'Create an account to open your workspace.'}</p><div className="auth-tabs"><button type="button" className={mode === 'signin' ? 'selected' : ''} onClick={() => { setMode('signin'); setError(''); setMessage(''); }}>Sign in</button><button type="button" className={mode === 'signup' ? 'selected' : ''} onClick={() => { setMode('signup'); setError(''); setMessage(''); }}>Create account</button></div><form onSubmit={submit} className="form-stack"><label>Email address<input type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" /></label><label>Password<input type="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} minLength={6} required value={password} onChange={event => setPassword(event.target.value)} placeholder="At least 6 characters" /></label>{error && <div className="form-alert error">{error}</div>}{message && <div className="form-alert success">{message}</div>}{!configured && <div className="form-alert">Authentication is ready for a Supabase project. Add credentials in `.env.local` to activate it.</div>}<button className="button button-primary full" disabled={busy || !configured}>{busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'} <ArrowUpRight size={18} /></button></form><span className="auth-note">Your projects stay private until your team is ready to share.</span></div></div></div>;
}
