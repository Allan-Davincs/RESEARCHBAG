import Link from 'next/link';

export function Footer() {
  return <footer className="site-footer"><div className="container footer-inner"><div><strong>researchbag<span>.</span></strong><p>Private drafts, team approval, and public research pages.</p></div><div className="footer-links"><Link href="/explore">Explore research</Link><Link href="/workspace">BagBox</Link><Link href="/signin">Sign in</Link></div><span className="footer-note">For research teams and independent researchers.</span></div></footer>;
}
