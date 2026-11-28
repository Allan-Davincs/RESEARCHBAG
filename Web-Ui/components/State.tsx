import Link from 'next/link';
import { AlertCircle, LoaderCircle } from 'lucide-react';

export function LoadingState({ label = 'Loading your research…' }: { label?: string }) {
  return <div className="state-card"><LoaderCircle className="spin" size={26} /><p>{label}</p></div>;
}

export function ErrorState({ message }: { message: string }) {
  return <div className="state-card error-state"><AlertCircle size={26} /><h3>Something needs attention</h3><p>{message}</p><Link href="/">Back to home</Link></div>;
}

export function EmptyState({ title, description, href, action }: { title: string; description: string; href?: string; action?: string }) {
  return <div className="state-card empty-state"><span className="empty-mark">✳</span><h3>{title}</h3><p>{description}</p>{href && action && <Link className="button button-dark" href={href}>{action}</Link>}</div>;
}
