import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHero from '../components/ui/PageHero';
import SectionHeading from '../components/ui/SectionHeading';
import EmptyState from '../components/ui/EmptyState';
import { ARTICLES, JOURNALS, getJournal } from '../data/publications';
import { FALLBACK_PROJECTS } from '../data/fallbackProjects';
import { projectsAPI } from '../services/api';
import {
  BookOpen, Search, ExternalLink, FileText, ArrowRight,
  BadgeCheck, ShieldCheck, Download, ChevronDown,
} from 'lucide-react';

const Publications = () => {
  const [expanded, setExpanded] = useState(null);
  const [query, setQuery] = useState('');
  const [papers, setPapers] = useState(FALLBACK_PROJECTS.filter((project) => project.base_paper_url));

  useEffect(() => {
    let mounted = true;
    projectsAPI.getAll({ limit: 250 }).then((res) => {
      if (mounted && res.data?.success && res.data.projects?.length) {
        setPapers(res.data.projects.filter((project) => project.base_paper_url));
      }
    }).catch((error) => console.warn('Using cached IEEE paper list:', error?.message));
    return () => { mounted = false; };
  }, []);

  const articles = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return ARTICLES;
    return ARTICLES.filter((article) =>
      `${article.title} ${article.authors.join(' ')} ${article.keywords.join(' ')} ${getJournal(article.journalId)?.title || ''}`
        .toLowerCase().includes(term)
    );
  }, [query]);

  return (
    <div className="font-sans">
      <PageHero
        eyebrow="Research & publications"
        title="Knowledge recorded, reviewed and made discoverable"
        description="Explore peer-reviewed research records from our journals alongside the IEEE base papers behind the project catalogue."
      >
        <div className="relative max-w-xl">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search articles, authors or keywords..."
            className="w-full rounded-xl border-0 bg-white/95 py-3 pl-10 pr-4 text-sm text-brand-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-accent-400"
          />
        </div>
      </PageHero>

      {/* Journals */}
      <section className="container-page py-16 sm:py-20">
        <SectionHeading
          eyebrow="Our journals"
          title="Peer-reviewed publication venues"
          description="Open, interdisciplinary journals serving researchers across engineering, computing, materials and health sciences."
        />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {JOURNALS.map((journal) => (
            <div key={journal.id} className="surface surface-hover flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-xl font-black text-accent-600">{journal.abbreviation}</p>
                  <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-brand-700">{journal.category}</p>
                </div>
                <BookOpen className="h-5 w-5 text-slate-400" />
              </div>
              <h3 className="mt-4 text-xs font-black leading-5 text-brand-900">{journal.title}</h3>
              <div className="mt-auto space-y-1.5 border-t border-slate-100 pt-4 text-[11px] text-slate-500">
                <p>ISSN (online): {journal.issn}</p>
                <p className="flex items-center gap-1.5"><BadgeCheck className="h-3.5 w-3.5 text-emerald-600" /> {journal.review}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Articles */}
      <section className="border-y border-slate-200 bg-white py-16 sm:py-20">
        <div className="container-page">
          <SectionHeading
            eyebrow={`${articles.length} records`}
            title="Recent research articles"
            description="Select a record to read its abstract, authorship and publication metadata."
          />
          {articles.length === 0 ? (
            <EmptyState icon={Search} title="No articles matched" description="Try a different author, keyword or journal name." />
          ) : (
            <div className="space-y-4">
              {articles.map((article) => {
                const journal = getJournal(article.journalId);
                const isOpen = expanded === article.id;
                return (
                  <article key={article.id} className="surface overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setExpanded(isOpen ? null : article.id)}
                      className="flex w-full flex-col gap-3 p-5 text-left sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="max-w-4xl">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="chip">{journal?.abbreviation} · Vol. {article.volume}, Issue {article.issue}</span>
                          <span className="text-[10px] font-semibold text-slate-400">{article.year} · {article.pages}</span>
                        </div>
                        <h3 className="mt-3 text-sm font-black leading-snug text-brand-900 sm:text-base">{article.title}</h3>
                        <p className="mt-1.5 text-xs text-slate-500">{article.authors.join(', ')}</p>
                      </div>
                      <span className="flex shrink-0 items-center gap-1 text-xs font-bold text-accent-700">
                        {isOpen ? 'Hide' : 'Abstract'} <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                      </span>
                    </button>
                    {isOpen && (
                      <div className="animate-fadeIn border-t border-slate-100 bg-slate-50/60 px-5 py-5">
                        <p className="text-sm leading-7 text-slate-600">{article.abstract}</p>
                        <div className="mt-4 flex flex-wrap gap-2">
                          {article.keywords.map((keyword) => <span key={keyword} className="chip">{keyword}</span>)}
                        </div>
                        <div className="mt-5 flex flex-wrap items-center gap-4 text-[11px] text-slate-500">
                          <span className="font-mono">DOI: {article.doi}</span>
                          <a href={`https://doi.org/${article.doi}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-bold text-accent-700 hover:underline">
                            Resolve DOI <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* IEEE base papers */}
      <section className="container-page py-16 sm:py-20">
        <SectionHeading
          eyebrow="IEEE project papers"
          title="Research records behind the project catalogue"
          description="Each engineering project is linked to its IEEE base paper and a full technical report."
          action={<Link to="/projects" className="btn-outline !py-2 text-xs">Explore projects <ArrowRight className="h-3.5 w-3.5" /></Link>}
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {papers.map((paper) => (
            <div key={paper.id} className="surface flex flex-col p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-black text-accent-700">{paper.project_code}</span>
                <span className="chip"><FileText className="h-3 w-3" /> IEEE {paper.ieee_year || 2024}</span>
              </div>
              <h3 className="mt-3 text-sm font-black leading-snug text-brand-900">{paper.title}</h3>
              <p className="mt-2 line-clamp-2 text-xs leading-6 text-slate-600">{paper.short_description}</p>
              <div className="mt-auto flex flex-wrap gap-2 pt-5">
                <Link to={`/projects/${paper.slug || paper.id}`} className="btn-dark !px-3 !py-2 text-[11px]">Full record</Link>
                <a href={`/api/projects/${paper.id}/base-paper`} target="_blank" rel="noreferrer" className="btn-outline !px-3 !py-2 text-[11px]">
                  <Download className="h-3.5 w-3.5" /> Base paper
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="container-page pb-16 sm:pb-20">
        <div className="flex flex-col gap-5 rounded-3xl bg-brand-900 p-7 text-white sm:flex-row sm:items-center sm:justify-between sm:p-9">
          <div className="max-w-2xl">
            <span className="eyebrow-light"><ShieldCheck className="h-3.5 w-3.5" /> Publication ethics</span>
            <h2 className="mt-4 text-xl font-black sm:text-2xl">Need help preparing a manuscript for publication?</h2>
            <p className="mt-2 text-xs leading-6 text-slate-300">
              Our team supports formatting, citation checks, review responses and ethical compliance — without compromising authorship or originality.
            </p>
          </div>
          <Link to="/contact" className="btn-primary shrink-0 text-xs">Speak to an editor</Link>
        </div>
      </section>
    </div>
  );
};

export default Publications;
