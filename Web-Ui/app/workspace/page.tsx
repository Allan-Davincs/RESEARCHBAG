'use client';

import Link from 'next/link';
import { ArrowRight, ArrowUpRight, BookOpen, Check, ChevronRight, Compass, FileText, FolderOpen, Menu, Plus, Search, UsersRound, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ApiError, api } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import type { Invitation, Project } from '@/lib/types';
import './workspace.css';

export default function WorkspacePage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error' | 'signedout'>('loading');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [mobileMenu, setMobileMenu] = useState(false);

  async function load() {
    try {
      const auth = supabase();
      if (!auth) {
        setStatus('signedout');
        return;
      }
      const { data } = await auth.auth.getSession();
      if (!data.session) {
        setStatus('signedout');
        return;
      }
      const [own, pending] = await Promise.all([
        api<Project[]>('/projects/mine', {}, true),
        api<Invitation[]>('/projects/invitations/me', {}, true),
      ]);
      setProjects(own);
      setInvitations(pending);
      setStatus('ready');
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) setStatus('signedout');
      else {
        setError((err as Error).message);
        setStatus('error');
      }
    }
  }

  useEffect(() => { void load(); }, []);

  async function accept(id: string) {
    setBusy(id);
    setError('');
    try {
      await api(`/projects/invitations/${id}/accept`, { method: 'POST' }, true);
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const visibleProjects = projects.filter(project =>
    `${project.title} ${project.field}`.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const isGuest = status === 'signedout';

  return (
    <div className="bag-workspace">
      <button className="bag-mobile-toggle" type="button" onClick={() => setMobileMenu(true)} aria-label="Open workspace menu"><Menu size={22} /> BagBox</button>
      {mobileMenu && <button className="bag-scrim" type="button" onClick={() => setMobileMenu(false)} aria-label="Close workspace menu" />}
      <aside className={`bag-sidebar ${mobileMenu ? 'is-open' : ''}`} aria-label="Workspace navigation">
        <div className="bag-sidebar-top">
          <Link href="/workspace" className="bag-logo" onClick={() => setMobileMenu(false)}><span className="bag-logo-mark"><FolderOpen size={21} /></span><span><strong>BagBox</strong><small>RESEARCHBAG WORKSPACE</small></span></Link>
          <button className="bag-close" type="button" onClick={() => setMobileMenu(false)} aria-label="Close workspace menu"><X size={20} /></button>
        </div>
        <Link className="bag-new-button" href={isGuest ? '/signup' : '/projects/new'} onClick={() => setMobileMenu(false)}><Plus size={19} /> {isGuest ? 'Create an account' : 'New research'} <ArrowUpRight size={17} /></Link>
        <nav className="bag-nav" aria-label="Workspace links">
          <Link href="/workspace" className="is-active" onClick={() => setMobileMenu(false)}><FolderOpen size={18} /> BagBox home</Link>
          <Link href="/explore" onClick={() => setMobileMenu(false)}><Compass size={18} /> Explore research</Link>
          <Link href={isGuest ? '/signin?next=%2Fprofile' : '/profile'} onClick={() => setMobileMenu(false)}><UsersRound size={18} /> Researcher profile</Link>
        </nav>
        <div className="bag-sidebar-section">
          <div className="bag-sidebar-heading"><span>YOUR PROJECTS</span><span>{status === 'ready' ? projects.length : '—'}</span></div>
          {status === 'ready' && <label className="bag-search"><Search size={16} /><span className="sr-only">Search your projects</span><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search your projects" /></label>}
          <div className="bag-sidebar-projects">
            {status === 'ready' && visibleProjects.length > 0 ? visibleProjects.slice(0, 12).map(project => (
              <Link key={project.id} href={`/projects/${project.id}`} onClick={() => setMobileMenu(false)} title={project.title}><span className={`bag-project-dot ${project.status === 'PUBLISHED' ? 'published' : ''}`} /><span>{project.title}</span></Link>
            )) : <p>{status === 'ready' ? (search ? 'No matching projects.' : 'Your projects will appear here.') : 'Sign in to see your projects.'}</p>}
          </div>
        </div>
        <div className="bag-sidebar-bottom"><span className="bag-help-icon"><UsersRound size={17} /></span><div><strong>Research grows together.</strong><p>Invite collaborators from any project.</p></div></div>
      </aside>

      <div className="bag-main">
        <div className="bag-topbar"><span><span className="bag-online-dot" /> {isGuest ? 'BAGBOX PREVIEW' : 'YOUR RESEARCH SPACE'}</span><Link href="/explore">Explore public work <ArrowUpRight size={16} /></Link></div>
        <div className="bag-content">
          <div className="bag-hero">
            <div className="bag-hero-emblem"><FolderOpen size={23} /></div>
            <div className="bag-eyebrow">{isGuest ? 'EXPLORE THE WORKSPACE' : 'YOUR RESEARCH WORKSPACE'}</div>
            <h1>BagBox<span>.</span></h1>
            <p>{isGuest ? 'See how your projects, collaborators, and invitations fit together. Sign in when you are ready to start working.' : 'Keep your projects, collaborators, and invitations together. Pick up where your research left off.'}</p>
            <div className="bag-hero-actions"><Link href={isGuest ? '/signup' : '/projects/new'} className="bag-hero-primary"><Plus size={18} /> {isGuest ? 'Create an account' : 'New project'}</Link><Link href="/explore" className="bag-hero-secondary">Explore published work <ArrowUpRight size={17} /></Link></div>
          </div>

          {status === 'loading' && <div className="bag-state" role="status">Opening BagBox…</div>}
          {isGuest && <>
            <div className="bag-state bag-signin-state"><div className="bag-state-icon"><BookOpen size={21} /></div><div><h2>You are viewing BagBox as a guest.</h2><p>You can explore the workspace now. Sign in to see your private projects and invitations.</p></div><Link href="/signin?next=%2Fworkspace" className="bag-state-link">Sign in <ArrowRight size={17} /></Link></div>
            <div className="bag-section-title bag-preview-title"><div><span>WHAT YOU CAN DO</span><h2>Research in one place</h2></div></div>
            <div className="bag-action-grid">
              <Link href="/signup" className="bag-action-card"><span className="bag-action-icon green"><Plus size={21} /></span><strong>Write a private draft</strong><p>Start a project in Markdown and save your work.</p><ArrowUpRight className="bag-action-arrow" size={18} /></Link>
              <Link href="/signup" className="bag-action-card"><span className="bag-action-icon lavender"><UsersRound size={21} /></span><strong>Work with a team</strong><p>Invite collaborators and collect approval for a submitted revision.</p><ArrowUpRight className="bag-action-arrow" size={18} /></Link>
              <Link href="/explore" className="bag-action-card"><span className="bag-action-icon peach"><Compass size={21} /></span><strong>Explore public research</strong><p>Read work that researchers have published.</p><ArrowUpRight className="bag-action-arrow" size={18} /></Link>
            </div>
          </>}
          {status === 'error' && <div className="bag-state bag-error-state" role="alert"><h2>We couldn&apos;t open your projects.</h2><p>{error}</p><button type="button" onClick={() => { setStatus('loading'); void load(); }}>Try again <ArrowRight size={16} /></button></div>}
          {status === 'ready' && <>
            {error && <div className="form-alert error" role="alert">{error}</div>}
            <div className="bag-section-title"><div><span>OVERVIEW</span><h2>Your research</h2></div><span>{projects.length} project{projects.length === 1 ? '' : 's'} · {invitations.length} invitation{invitations.length === 1 ? '' : 's'}</span></div>
            <div className="bag-action-grid">
              <Link href="/projects/new" className="bag-action-card"><span className="bag-action-icon green"><Plus size={21} /></span><strong>Start a project</strong><p>Build privately, then invite your team.</p><ArrowUpRight className="bag-action-arrow" size={18} /></Link>
              <Link href="/explore" className="bag-action-card"><span className="bag-action-icon peach"><Compass size={21} /></span><strong>Explore research</strong><p>Read work shared by other researchers.</p><ArrowUpRight className="bag-action-arrow" size={18} /></Link>
              <Link href={invitations.length ? '#bag-invitations' : projects.length ? `/projects/${projects[0].id}` : '/projects/new'} className="bag-action-card"><span className="bag-action-icon lavender"><UsersRound size={21} /></span><strong>{invitations.length ? 'Join a team' : 'Collaborate'}</strong><p>{invitations.length ? `${invitations.length} invitation${invitations.length === 1 ? '' : 's'} waiting for you.` : projects.length ? 'Open a project to invite collaborators.' : 'Start a project, then invite collaborators.'}</p><ArrowUpRight className="bag-action-arrow" size={18} /></Link>
            </div>
            {invitations.length > 0 && <section id="bag-invitations" className="bag-list-section"><div className="bag-list-heading"><div><span>COLLABORATE</span><h2>Team invitations</h2></div></div><div className="bag-list">{invitations.map(item => <div className="bag-list-row" key={item.id}><span className="bag-row-icon"><UsersRound size={20} /></span><div className="bag-row-copy"><strong>{item.title}</strong><p>Invited as {item.role.toLowerCase()}</p></div><button className="bag-join-button" type="button" disabled={busy === item.id} onClick={() => accept(item.id)}>{busy === item.id ? 'Joining…' : <><Check size={16} /> Join team</>}</button></div>)}</div></section>}
            <section className="bag-list-section"><div className="bag-list-heading"><div><span>RECENT ACTIVITY</span><h2>Your projects</h2></div><Link href="/projects/new">New project <Plus size={16} /></Link></div>{projects.length === 0 ? <div className="bag-empty"><FolderOpen size={26} /><h3>Your first project starts here.</h3><p>Create a private project to collect your work and invite your team.</p><Link href="/projects/new">Create your first project <ArrowRight size={16} /></Link></div> : <div className="bag-list">{projects.slice(0, 5).map(project => <Link className="bag-list-row bag-project-row" href={`/projects/${project.id}`} key={project.id}><span className="bag-row-icon"><FileText size={20} /></span><div className="bag-row-copy"><strong>{project.title}</strong><p>{project.field} <span>·</span> Revision {project.revision}</p></div><span className={`bag-row-status ${project.status === 'PUBLISHED' ? 'published' : ''}`}>{project.status === 'PUBLISHED' ? 'Published' : 'Private'}</span><ChevronRight size={18} className="bag-chevron" /></Link>)}</div>}</section>
          </>}
        </div>
      </div>
    </div>
  );
}
