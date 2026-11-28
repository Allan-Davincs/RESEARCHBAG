'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { useState } from 'react';

const links = [
  { href: '/explore', label: 'Explore' },
  { href: '/workspace', label: 'Workspace' },
  { href: '/profile', label: 'Profile' },
];

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link href="/" className="brand" aria-label="ResearchBag home" onClick={() => setOpen(false)}>
          <span className="brand-symbol" aria-hidden="true"><span /><span /><span /></span>
          <span>research<span className="brand-accent">bag</span><span className="brand-period">.</span></span>
        </Link>
        <nav className={`main-nav ${open ? 'open' : ''}`} aria-label="Main navigation">
          {links.map(link => <Link key={link.href} href={link.href} className={pathname === link.href ? 'active' : ''} onClick={() => setOpen(false)}>{link.label}</Link>)}
          <Link href="/signin" className="mobile-auth" onClick={() => setOpen(false)}>Sign in</Link>
        </nav>
        <Link href="/signup" className="header-action">Get started <ArrowUpRight size={16} /></Link>
        <button className="menu-button" type="button" onClick={() => setOpen(!open)} aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open}>{open ? <X size={22} /> : <Menu size={22} />}</button>
      </div>
    </header>
  );
}
