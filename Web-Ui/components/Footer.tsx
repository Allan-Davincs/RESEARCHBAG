import Link from 'next/link';

export function Footer() {
  return <footer className="site-footer"><div className="container footer-inner"><div><strong>researchbag<span>.</span></strong><p>A home for research in progress and ready to share.</p></div><div className="footer-links"><Link href="/explore">Explore research</Link><Link href="/workspace">Your workspace</Link><Link href="/signup">Join ResearchBag</Link></div><span className="footer-note">Built for curious minds, everywhere.</span></div></footer>;
}
