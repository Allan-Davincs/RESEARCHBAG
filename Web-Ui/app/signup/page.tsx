'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowUpRight, Check, Eye, EyeOff, KeyRound, Mail } from 'lucide-react';
import { AuthShell } from '@/components/AuthShell';
import { supabase } from '@/lib/supabase';

export default function SignUpPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const configured = !!supabase();

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError('');
    if (password !== confirm) { setError('Your passwords do not match.'); return; }
    const client = supabase();
    if (!client) { setError('Authentication is not configured yet. Add the Supabase URL and publishable key to the web app environment.'); return; }
    setBusy(true);
    try {
      const result = await client.auth.signUp({ email: email.trim(), password });
      if (result.error) { setError(result.error.message); return; }
      if (result.data.session) { router.replace('/workspace'); router.refresh(); }
      else setSent(true);
    } catch { setError('We could not reach the authentication service. Please try again.'); }
    finally { setBusy(false); }
  }

  return <AuthShell mode="signup">{sent ? <div className="identity-success"><div className="identity-success-icon"><Mail size={30} /></div><span className="section-index">ONE MORE STEP</span><h2>Check your inbox.</h2><p>If email confirmation is enabled, Supabase has sent a link to <strong>{email}</strong>. Open it to confirm your account, then sign in.</p><Link href="/signin" className="identity-submit">Go to sign in <ArrowUpRight size={19} /></Link></div> : <><div className="identity-form-heading"><span className="section-index">JOIN THE COMMUNITY</span><h2>Make room for your ideas.</h2><p>Create a free account. Your first project begins privately.</p></div><form className="identity-form" onSubmit={submit}><label htmlFor="signup-email">Email address</label><div className="identity-input-wrap"><Mail size={19} /><input id="signup-email" type="email" autoComplete="email" required placeholder="you@example.com" value={email} onChange={event => setEmail(event.target.value)} /></div><label htmlFor="signup-password">Create password</label><div className="identity-input-wrap"><KeyRound size={19} /><input id="signup-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" minLength={8} required placeholder="At least 8 characters" value={password} onChange={event => setPassword(event.target.value)} /><button type="button" className="identity-password-toggle" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div><label htmlFor="signup-confirm">Confirm password</label><div className="identity-input-wrap"><Check size={19} /><input id="signup-confirm" type={showPassword ? 'text' : 'password'} autoComplete="new-password" minLength={8} required placeholder="Enter it again" value={confirm} onChange={event => setConfirm(event.target.value)} /></div><p className="identity-hint">Use at least 8 characters. You can complete your researcher profile after joining.</p>{error && <div className="identity-alert error" role="alert">{error}</div>}{!configured && <div className="identity-alert">Set the web app&apos;s Supabase environment variables to activate sign-up.</div>}<button className="identity-submit" type="submit" disabled={busy || !configured}>{busy ? 'Creating account…' : 'Create my account'} <ArrowUpRight size={19} /></button></form></>}</AuthShell>;
}
