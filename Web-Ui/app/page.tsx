import Link from 'next/link';
import { ArrowUpRight, Check, FileText, Globe2, LockKeyhole, UsersRound } from 'lucide-react';
import { useTranslations } from 'next-intl';
import './home.css';

export default function Home() {
  const t = useTranslations('Home');
  return <>
    <section className="home-hero"><div className="container home-hero-grid">
      <div className="home-hero-copy">
        <span className="home-kicker">{t('kicker')}</span>
        <h1>{t('title')}</h1>
        <p>{t('intro')}</p>
        <div className="home-actions"><Link href="/explore" className="button button-dark">{t('explore')} <ArrowUpRight size={18} /></Link><Link href="/signup" className="button button-outline">{t('create')}</Link></div>
        <p className="home-small-note">{t('audience')}</p>
      </div>
      <div className="home-product" aria-label="Preview of the BagBox Markdown editor">
        <div className="home-product-top"><span className="home-product-logo"><FileText size={18} /> BagBox</span><span>{t('preview')}</span></div>
        <div className="home-product-body"><div className="home-product-label">{t('privateDraft')}</div><h2>{t('editor')}</h2><p>{t('editorIntro')}</p>
          <div className="home-product-editor"><div className="home-product-editor-top"><span>{t('content')}</span><span>{t('markdown')}</span></div><pre>{t('example')}</pre></div>
          <div className="home-product-footer"><span><Check size={15} /> {t('saved')}</span><span className="home-product-submit">{t('submit')}</span></div>
        </div>
        <div className="home-product-caption">{t('previewNote')}</div>
      </div>
    </div></section>
    <section className="home-capabilities"><div className="container">
      <div className="home-section-head"><span className="section-index">{t('featuresKicker')}</span><h2>{t('featuresTitle')}</h2><p>{t('featuresIntro')}</p></div>
      <div className="home-capability-grid">
        <article><span className="home-feature-icon"><FileText size={23} /></span><h3>{t('featureWrite')}</h3><p>{t('featureWriteBody')}</p></article>
        <article><span className="home-feature-icon"><UsersRound size={23} /></span><h3>{t('featureReview')}</h3><p>{t('featureReviewBody')}</p></article>
        <article><span className="home-feature-icon"><Globe2 size={23} /></span><h3>{t('featureShare')}</h3><p>{t('featureShareBody')}</p></article>
      </div>
    </div></section>
    <section className="home-rules"><div className="container home-rules-grid"><span className="home-rules-icon"><LockKeyhole size={28} /></span><div><span className="section-index">{t('approvalKicker')}</span><h2>{t('approvalTitle')}</h2><p>{t('approvalBody')}</p></div></div></section>
  </>;
}
