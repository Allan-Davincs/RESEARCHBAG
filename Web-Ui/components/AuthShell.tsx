import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, Check, FileText, Globe2, LockKeyhole, Sparkles, UsersRound } from 'lucide-react';
import type { ReactNode } from 'react';

type AuthShellProps = { mode: 'signin' | 'signup'; children: ReactNode };

export function AuthShell({ mode, children }: AuthShellProps) {
  const signup = mode === 'signup';
  return <div className={`identity-page ${signup ? 'identity-signup' : 'identity-signin'}`}>
    <div className="identity-stage"><div className="identity-stage-inner">
      <span className="identity-kicker"><Sparkles size={15} /> THE HOME OF CURIOUS MINDS</span>
      <h1>{signup ? <>Ideas are better<br /><em>when they grow together.</em></> : <>Pick up where<br /><em>your curiosity left off.</em></>}</h1>
      <p>{signup ? 'Give your research a place to begin, a team to grow with, and a path to share what you discover.' : 'Your work, your people, and your next big question are right where you left them.'}</p>
      <div className="identity-illustration" aria-hidden="true"><div className="identity-gridline gridline-one" /><div className="identity-gridline gridline-two" /><div className="identity-note note-back"><span className="note-mini-icon"><FileText size={17} /></span><span className="note-line long" /><span className="note-line short" /></div><div className="identity-note note-front"><div className="note-top"><span className="note-mini-icon"><Sparkles size={18} /></span><span>IN PROGRESS</span><span className="note-dots">•••</span></div><strong>Where a question<br />becomes a project.</strong><span className="note-line long" /><span className="note-line mid" /><span className="note-line short" /><div className="note-people"><i>A</i><i>M</i><i>+</i><small>Ideas move forward together</small></div></div><div className="identity-floating float-top"><UsersRound size={18} /> Bring your team</div><div className="identity-floating float-bottom"><span><Check size={17} /></span> Ready when you are</div></div>
      <div className="identity-stage-foot"><span><LockKeyhole size={17} /> Private by default</span><span><Globe2 size={17} /> Made to be shared</span></div>
    </div></div>
    <div className="identity-form-side"><div className="identity-form-inner"><Link href="/" className="identity-back"><ArrowLeft size={16} /> Back to ResearchBag</Link>{children}<div className="identity-switch">{signup ? <>Already have an account? <Link href="/signin">Sign in <ArrowUpRight size={15} /></Link></> : <>New to ResearchBag? <Link href="/signup">Create an account <ArrowUpRight size={15} /></Link></>}</div></div></div>
  </div>;
}
