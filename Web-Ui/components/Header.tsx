import Link from 'next/link';
import { useTranslations } from 'next-intl';

export function Header() {
  const t = useTranslations('Navigation');
  const links = [
    { href: '/explore', label: t('explore') },
    { href: '/workspace', label: t('workspace') },
    { href: '/signin', label: t('signin') },
  ];
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link href="/" className="brand" aria-label="ResearchBag home">
          <span className="brand-symbol" aria-hidden="true"><span /><span /><span /></span>
          <span>research<span className="brand-accent">bag</span><span className="brand-period">.</span></span>
        </Link>
        <nav className="main-nav" aria-label="Main navigation">
          {links.map(link => <Link key={link.href} href={link.href}>{link.label}</Link>)}
        </nav>
      </div>
    </header>
  );
}
