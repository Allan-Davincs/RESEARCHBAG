import { Suspense } from 'react';
import ExploreResults from './results';

export default function ExplorePage() {
  return <Suspense fallback={<div className="page-shell"><div className="container"><div className="explore-skeleton" aria-label="Loading publications" /></div></div>}><ExploreResults /></Suspense>;
}
