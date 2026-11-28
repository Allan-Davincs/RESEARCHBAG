'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowUpRight, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { EmptyState } from '@/components/State';
import { api } from '@/lib/api';
import type { PublicationPage } from '@/lib/types';
import './explore.css';

export default function ExploreResults() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const q = searchParams.get('q') ?? '';
  const field = searchParams.get('field') ?? '';
  const country = searchParams.get('country') ?? '';
  const sort = searchParams.get('sort') === 'oldest' ? 'oldest' : 'newest';
  const [input, setInput] = useState(q);
  const [fieldInput, setFieldInput] = useState(field);
  const [countryInput, setCountryInput] = useState(country);
  const publications = useInfiniteQuery({
    queryKey: ['publications', q, field, country, sort],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ limit: '20', sort });
      if (q) params.set('q', q);
      if (field) params.set('field', field);
      if (country) params.set('country', country);
      if (pageParam) params.set('cursor', pageParam);
      return api<PublicationPage>('/publications?' + params);
    },
    getNextPageParam: last => last.nextCursor,
  });
  const items = publications.data?.pages.flatMap(page => page.items) ?? [];

  function update(values: Record<string, string>, replace = false) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    const href = '/explore?' + next.toString();
    if (replace) router.replace(href, { scroll: false });
    else router.push(href, { scroll: false });
  }

  useEffect(() => { setInput(q); setFieldInput(field); setCountryInput(country); }, [q, field, country]);
  useEffect(() => {
    if (input === q) return;
    const timeout = window.setTimeout(() => update({ q: input.trim() }, true), 350);
    return () => window.clearTimeout(timeout);
  }, [input, q]);
  return <div className="page-shell"><div className="container">
    <div className="page-intro"><span className="section-index">THE PUBLIC LIBRARY</span><h1>Explore what&apos;s<br /><em>being discovered.</em></h1><p>Read research and projects shared by teams across fields and borders.</p></div>
    <div className="search-bar"><Search size={21} /><input aria-label="Search publications" placeholder="Search titles, summaries, or content" value={input} onChange={event => setInput(event.target.value)} /></div>
    <form className="explore-filters" onSubmit={event => { event.preventDefault(); update({ field: fieldInput.trim(), country: countryInput.trim().toUpperCase() }); }}>
      <label>Field<input value={fieldInput} onChange={event => setFieldInput(event.target.value)} placeholder="e.g. Energy" maxLength={100} /></label>
      <label>Research country (2-letter code)<input value={countryInput} onChange={event => setCountryInput(event.target.value.toUpperCase())} placeholder="e.g. KE" maxLength={2} pattern="[A-Z]{2}" /></label>
      <label>Sort<select value={sort} onChange={event => update({ sort: event.target.value })}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></label>
      <button className="button button-dark" type="submit">Apply filters</button>
    </form>
    {publications.isPending ? <div className="publication-grid" role="status" aria-label="Loading publications">{Array.from({ length: 6 }, (_, index) => <div className="explore-skeleton" key={index} />)}</div>
      : publications.isError && items.length === 0 ? <div className="state-card error-state" role="alert"><h2>Could not load publications</h2><p>{publications.error.message}</p><button className="button button-outline" onClick={() => publications.refetch()}>Try again</button></div>
      : items.length === 0 ? <EmptyState title="No publications found" description={q || field || country ? 'Try a different search or filter.' : 'Publications will appear after teams approve and share their work.'} href={q || field || country ? undefined : '/signup'} action={q || field || country ? undefined : 'Start a project'} />
      : <><p className="explore-count" aria-live="polite">Showing {items.length} publication{items.length === 1 ? '' : 's'}{publications.hasNextPage ? ' and more' : ''}</p><div className="publication-grid">{items.map(item => <Link className="publication-card" href={'/publications/' + item.id} key={item.id}><span className="pub-field">{item.field}{item.country_code ? ' · ' + item.country_code : ''}</span><h2>{item.title}</h2><p>{item.summary}</p><div className="pub-bottom"><span>{new Date(item.published_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</span><ArrowUpRight size={19} /></div></Link>)}</div>{publications.isFetchNextPageError && <p role="alert">{publications.error.message}</p>}{publications.hasNextPage && <button className="button button-outline explore-more" type="button" onClick={() => publications.fetchNextPage()} disabled={publications.isFetchingNextPage}>{publications.isFetchingNextPage ? 'Loading…' : 'Load more publications'}</button>}</>}
  </div></div>;
}
