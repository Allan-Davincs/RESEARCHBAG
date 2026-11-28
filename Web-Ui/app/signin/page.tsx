'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowUpRight, Eye, EyeOff, KeyRound, Mail } from 'lucide-react';
import { AuthShell } from '@/components/AuthShell';
import { supabase } from '@/lib/supabase';

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const configured = !!supabase();

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError('');
    const client = supabase();
    if (!client) { setError('Authentication is not configured yet. Add the Supabase URL and publishable key to the web app environment.'); return; }
    setBusy(true);
    try {
      const result = await client.auth.signInWithPassword({ email: email.trim(), password });
      if (result.error) { setError(result.error.message); return; }
      router.replace('/workspace'); router.refresh();
    } catch { setError('We could not reach the authentication service. Please try again.'); }
    finally { setBusy(false); }
  }

  return <AuthShell mode="signin"><div className="identity-form-heading"><span className="section-index">WELCOME BACK</span><h2>Your research is waiting.</h2><p>Sign in to your workspace and keep moving.</p></div><form className="identity-form" onSubmit={submit}><label htmlFor="signin-email">Email address</label><div className="identity-input-wrap"><Mail size={19} /><input id="signin-email" type="email" autoComplete="email" required placeholder="you@example.com" value={email} onChange={event => setEmail(event.target.value)} /></div><label htmlFor="signin-password">Password</label><div className="identity-input-wrap"><KeyRound size={19} /><input id="signin-password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required placeholder="Enter your password" value={password} onChange={event => setPassword(event.target.value)} /><button type="button" className="identity-password-toggle" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>{error && <div className="identity-alert error" role="alert">{error}</div>}{!configured && <div className="identity-alert">Set the web app&apos;s Supabase environment variables to activate sign-in.</div>}<button className="identity-submit" type="submit" disabled={busy || !configured}>{busy ? 'Signing in…' : 'Sign in to ResearchBag'} <ArrowUpRight size={19} /></button></form><div className="identity-privacy"><KeyRound size={15} /> Your workspace stays private until you choose to publish.</div></AuthShell>;
}
