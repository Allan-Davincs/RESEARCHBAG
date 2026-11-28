'use client';

import Link from 'next/link';
import { ArrowUpRight, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { EmptyState, ErrorState, LoadingState } from '@/components/State';
import { api } from '@/lib/api';
import type { PublicationSummary } from '@/lib/types';

export default function ExplorePage() {
  const [items, setItems] = useState<PublicationSummary[]>([]);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');
  useEffect(() => { api<PublicationSummary[]>('/publications').then(data => { setItems(data); setStatus('ready'); }).catch(err => { setError(err.message); setStatus('error'); }); }, []);
  const visible = useMemo(() => items.filter(item => `${item.title} ${item.summary} ${item.field}`.toLowerCase().includes(query.toLowerCase())), [items, query]);
  return <div className="page-shell"><div className="container"><div className="page-intro"><span className="section-index">THE PUBLIC LIBRARY</span><h1>Explore what&apos;s<br /><em>being discovered.</em></h1><p>Read research and projects shared by teams across fields and borders.</p></div><div className="search-bar"><Search size={21} /><input aria-label="Search publications" placeholder="Search by title, field, or topic" value={query} onChange={event => setQuery(event.target.value)} /><span>{visible.length} {visible.length === 1 ? 'result' : 'results'}</span></div>{status === 'loading' ? <LoadingState label="Finding published work…" /> : status === 'error' ? <ErrorState message={error} /> : visible.length === 0 ? <EmptyState title={items.length ? 'No matches yet' : 'The library is waiting for its first publication'} description={items.length ? 'Try another search term.' : 'Publications will appear here after a research team approves and shares its work.'} href={items.length ? undefined : '/signup'} action={items.length ? undefined : 'Start a project'} /> : <div className="publication-grid">{visible.map(item => <Link className="publication-card" href={`/publications/${item.id}`} key={item.id}><span className="pub-field">{item.field}</span><h2>{item.title}</h2><p>{item.summary}</p><div className="pub-bottom"><span>{new Date(item.published_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</span><ArrowUpRight size={19} /></div></Link>)}</div>}</div></div>;
}
