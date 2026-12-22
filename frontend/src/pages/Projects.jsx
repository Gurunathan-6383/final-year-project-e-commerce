import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { projectsAPI } from '../services/api';
import ProjectCard from '../components/ProjectCard';
import PageHero from '../components/ui/PageHero';
import SectionHeading from '../components/ui/SectionHeading';
import EmptyState from '../components/ui/EmptyState';
import { useDomains } from '../context/DomainContext';
import {
  getDomainById, getDomainIconName, getDomainSlug, getPrimaryDomain, projectsInDomain
} from '../data/domains';
import { FALLBACK_PROJECTS, FALLBACK_CATEGORIES } from '../data/fallbackProjects';
import {
  Brain, Cpu, Wifi, Globe, Smartphone, Cloud, ShieldCheck,
  BarChart3, Microchip, Zap, Network, Layers,
  Search, ArrowUpDown, RotateCcw, Loader2, SlidersHorizontal,
} from 'lucide-react';

const DOMAIN_ICONS = { Brain, Cpu, Wifi, Globe, Smartphone, Cloud, ShieldCheck, BarChart3, Microchip, Zap, Network, Layers };

const PAGE_SIZES = [
  { value: 'all', label: 'All' },
  { value: '12', label: '12' },
  { value: '24', label: '24' },
  { value: '48', label: '48' },
];

const SORTS = [
  { value: 'featured', label: 'Featured first' },
  { value: 'year_desc', label: 'Latest IEEE year' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'title_asc', label: 'Title: A to Z' },
];

/** Keep the numbered controls compact while always exposing the first/last page. */
const pageNumbersFor = (current, total) => {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);

  const pages = new Set([1, total, current - 1, current, current + 1]);
  if (current <= 3) [2, 3, 4].forEach((pageNumber) => pages.add(pageNumber));
  if (current >= total - 2) [total - 3, total - 2, total - 1].forEach((pageNumber) => pages.add(pageNumber));

  const ordered = [...pages].filter((pageNumber) => pageNumber >= 1 && pageNumber <= total).sort((a, b) => a - b);
  const result = [];
  ordered.forEach((pageNumber, index) => {
    if (index > 0 && pageNumber - ordered[index - 1] > 1) result.push(`ellipsis-${pageNumber}`);
    result.push(pageNumber);
  });
  return result;
};

const Projects = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [projects, setProjects] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [catalogueError, setCatalogueError] = useState(false);
  const { domains, ready: domainsReady } = useDomains();

  // Accept both domain slugs (?domain=cyber-security) and numeric domain ids.
  const requestedDomain = searchParams.get('domain') || 'all';
  // A requested domain cannot be resolved until the API-backed catalogue has
  // loaded. Until then, hold the results instead of briefly showing every
  // project under an unresolved domain filter.
  const domainCatalogueReady = requestedDomain === 'all' || domainsReady;
  const domain = useMemo(() => {
    if (requestedDomain === 'all') return 'all';
    const match = getDomainById(requestedDomain, domains);
    if (match) return getDomainSlug(match);
    // Preserve the URL value until the API catalogue has resolved.
    return domainsReady ? 'all' : requestedDomain;
  }, [requestedDomain, domains, domainsReady]);
  const category = searchParams.get('category') || 'all';
  const year = searchParams.get('year') || 'all';
  const search = searchParams.get('search') || '';
  const sort = searchParams.get('sort') || 'featured';
  const parsedPage = Number(searchParams.get('page') || 1);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? Math.floor(parsedPage) : 1;
  const requestedSize = searchParams.get('size') || 'all';
  const pageSize = PAGE_SIZES.some((option) => option.value === requestedSize && option.value !== 'all')
    ? Number(requestedSize)
    : 'all';
  const [searchInput, setSearchInput] = useState(search);

  useEffect(() => setSearchInput(search), [search]);

  // The full catalogue is loaded once; filters only narrow this in-memory list.
  useEffect(() => {
    let mounted = true;
    const loadProjects = async () => {
      setLoading(true);
      try {
        const result = await projectsAPI.getAllPages({ sort: 'featured' });
        if (!result.success) throw new Error('Project API returned an unsuccessful response.');
        if (!mounted) return;
        setProjects(result.projects || []);
        setCatalogueError(false);
      } catch (error) {
        // Keep the catalogue browsable offline, but make the fallback visible.
        console.warn('Using offline project catalogue:', error?.message);
        if (mounted) {
          setProjects(FALLBACK_PROJECTS);
          setCatalogueError(true);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadProjects();
    return () => { mounted = false; };
  }, []);

  // Category counts follow the selected domain, so only this small list refetches.
  useEffect(() => {
    if (!domainCatalogueReady) return undefined;
    let mounted = true;
    const loadCategories = async () => {
      try {
        const response = await projectsAPI.getCategories({ domain });
        if (!mounted || !response.data?.success) return;
        setCategories(response.data.categories || []);
      } catch (error) {
        console.warn('Using offline project categories:', error?.message);
        if (mounted) setCategories(FALLBACK_CATEGORIES);
      }
    };
    loadCategories();
    return () => { mounted = false; };
  }, [domain, domainCatalogueReady]);

  const updateParams = (changes) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([key, value]) => {
      if (!value || value === 'all' || value === 1) next.delete(key);
      else next.set(key, String(value));
    });
    if (!('page' in changes)) next.delete('page');
    setSearchParams(next);
  };

  // Domain assignment is filtered strictly from the complete loaded catalogue.
  const domainProjects = useMemo(
    () => projectsInDomain(projects, domain, domains),
    [projects, domain, domains]
  );

  const availableYears = useMemo(() => {
    const values = new Set(
      projects.map((project) => Number(project.ieee_year)).filter((value) => Number.isFinite(value) && value > 0)
    );
    if (year !== 'all' && Number.isFinite(Number(year))) values.add(Number(year));
    return [...values].sort((a, b) => b - a);
  }, [projects, year]);

  const filtered = useMemo(() => {
    let result = [...domainProjects];
    if (category !== 'all') result = result.filter((p) => p.category_slug === category);
    if (year !== 'all') result = result.filter((p) => String(p.ieee_year) === String(year));
    if (search) {
      const query = search.toLowerCase();
      result = result.filter((p) =>
        `${p.title} ${p.project_code} ${p.technology} ${p.short_description} ${p.category_name || ''}`
          .toLowerCase().includes(query)
      );
    }
    if (sort === 'price_asc') result.sort((a, b) => Number(a.price) - Number(b.price));
    else if (sort === 'price_desc') result.sort((a, b) => Number(b.price) - Number(a.price));
    else if (sort === 'title_asc') result.sort((a, b) => a.title.localeCompare(b.title));
    else if (sort === 'year_desc') result.sort((a, b) => (b.ieee_year || 0) - (a.ieee_year || 0));
    else result.sort((a, b) => (Number(b.is_featured) - Number(a.is_featured)) || (b.id - a.id));
    return result;
  }, [domainProjects, category, year, search, sort]);

  const totalPages = pageSize === 'all' ? 1 : Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visible = pageSize === 'all'
    ? filtered
    : filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const pageNumbers = pageNumbersFor(currentPage, totalPages);

  const grouped = useMemo(() => {
    const map = new Map();
    visible.forEach((project) => {
      const key = getDomainSlug(getPrimaryDomain(project, domains)) || 'uncategorised';
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(project);
    });
    return [...map.entries()];
  }, [visible, domains]);

  const hasFilters = domain !== 'all' || category !== 'all' || year !== 'all' || !!search;
  const selectedDomain = getDomainById(domain, domains);

  return (
    <div className="font-sans">
      <PageHero
        eyebrow="Verified IEEE project repository"
        title="Discover Your Final-Year Research Project"
        description="Browse complete, execution-ready projects across engineering domains. Every record keeps its original project ID, category and research abstract — open any project for a full technical breakdown."
      >
        <form
          onSubmit={(event) => { event.preventDefault(); updateParams({ search: searchInput.trim(), page: 1 }); }}
          className="flex max-w-2xl flex-col gap-2 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by title, project code or technology..."
              className="w-full rounded-xl border-0 bg-white/95 py-3 pl-10 pr-4 text-sm text-brand-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-accent-400"
            />
          </div>
          <button type="submit" className="btn-primary shrink-0 !py-3">Search projects</button>
        </form>
      </PageHero>

      {catalogueError && (
        <div className="container-page pt-8">
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800">
            The live catalogue is unavailable right now. Showing the offline catalogue until the API responds.
          </div>
        </div>
      )}

      <div className="container-page space-y-12 py-12 sm:py-16">
        {/* Domain-wise organisation */}
        <section>
          <SectionHeading
            eyebrow="Browse by domain"
            title="Explore Projects Domain-Wise"
            description="Choose a research area to narrow the catalogue. Original project categories remain available in the filter bar below."
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            {domains.map((item) => {
              const Icon = DOMAIN_ICONS[getDomainIconName(item)] || Layers;
              const itemSlug = getDomainSlug(item);
              const count = projectsInDomain(projects, itemSlug, domains).length;
              const active = domain === itemSlug;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => updateParams({ domain: active ? 'all' : itemSlug, page: 1 })}
                  className={`group flex h-full flex-col items-start gap-3 rounded-2xl border p-4 text-left transition-all duration-300 ${
                    active
                      ? 'border-accent-500 bg-accent-50 shadow-lg shadow-accent-500/10'
                      : 'border-slate-200 bg-white hover:-translate-y-1 hover:border-accent-300 hover:shadow-lg'
                  }`}
                >
                  <span className={`rounded-xl p-2.5 ${active ? 'bg-accent-500 text-white' : 'bg-slate-100 text-brand-700 group-hover:bg-accent-50 group-hover:text-accent-700'}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="text-xs font-black leading-snug text-brand-900">{item.name}</span>
                  <span className="mt-auto text-[11px] font-semibold text-slate-500">{count} project{count === 1 ? '' : 's'}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Filters */}
        <section className="surface p-4 sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-700">
              <SlidersHorizontal className="h-4 w-4 text-accent-600" /> Refine catalogue
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by original category"
                value={category}
                onChange={(event) => updateParams({ category: event.target.value, page: 1 })}
                className="input !w-auto !py-2 text-xs"
              >
                <option value="all">All categories</option>
                {categories.map((item) => (
                  <option key={item.id} value={item.slug}>{item.name} ({item.project_count})</option>
                ))}
              </select>
              <select
                aria-label="Filter by IEEE year"
                value={year}
                onChange={(event) => updateParams({ year: event.target.value, page: 1 })}
                className="input !w-auto !py-2 text-xs"
              >
                <option value="all">All years</option>
                {availableYears.map((value) => (
                  <option key={value} value={value}>IEEE {value}</option>
                ))}
              </select>
              <div className="flex items-center gap-2">
                <ArrowUpDown className="h-4 w-4 text-slate-400" />
                <select
                  aria-label="Sort projects"
                  value={sort}
                  onChange={(event) => updateParams({ sort: event.target.value, page: 1 })}
                  className="input !w-auto !py-2 text-xs"
                >
                  {SORTS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="project-page-size" className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  Show
                </label>
                <select
                  id="project-page-size"
                  aria-label="Projects per page"
                  value={pageSize === 'all' ? 'all' : String(pageSize)}
                  onChange={(event) => updateParams({ size: event.target.value, page: 1 })}
                  className="input !w-auto !py-2 text-xs"
                >
                  {PAGE_SIZES.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>
              {hasFilters && (
                <button type="button" onClick={() => setSearchParams({})} className="btn-outline !px-3 !py-2 text-xs">
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Results */}
        {loading || !domainCatalogueReady ? (
          <div className="flex min-h-[45vh] flex-col items-center justify-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-accent-600" />
            <p className="text-xs font-semibold text-slate-500">
              {domainCatalogueReady ? 'Loading the project catalogue...' : 'Resolving project domains...'}
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Search}
            title={domain !== 'all' ? 'No projects found in this domain' : 'No projects matched your filters'}
            description={domain !== 'all'
              ? 'No projects are currently assigned to this domain. Try another domain or browse the full catalogue.'
              : 'Try another keyword, domain or category — the full catalogue is always one click away.'}
            action={<button type="button" onClick={() => setSearchParams({})} className="btn-primary text-xs">Clear all filters</button>}
          />
        ) : (
          <div className="space-y-14">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate-600">
                Showing <strong className="text-brand-900">{visible.length}</strong> of <strong className="text-brand-900">{filtered.length}</strong> projects
                {selectedDomain && <> in <strong className="text-accent-700">{selectedDomain.name}</strong></>}
              </p>
              {hasFilters && (
                <button type="button" onClick={() => setSearchParams({})} className="text-xs font-bold text-accent-700 hover:underline">
                  View all projects
                </button>
              )}
            </div>

            {hasFilters ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {visible.map((project) => <ProjectCard key={project.id} project={project} />)}
              </div>
            ) : (
              grouped.map(([domainSlug, items]) => {
                const info = getDomainById(domainSlug, domains);
                const Icon = DOMAIN_ICONS[getDomainIconName(info)] || Layers;
                return (
                  <section key={domainSlug} className="scroll-mt-24" id={`domain-${domainSlug}`}>
                    <SectionHeading
                      eyebrow={`${items.length} project${items.length === 1 ? '' : 's'}`}
                      title={info?.name || 'Project collection'}
                      description={info?.description}
                      action={
                        <button
                          type="button"
                          onClick={() => updateParams({ domain: domainSlug, page: 1 })}
                          className="btn-outline !py-2 text-xs"
                        >
                          <Icon className="h-4 w-4" /> View domain
                        </button>
                      }
                    />
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {items.map((project) => <ProjectCard key={project.id} project={project} />)}
                    </div>
                  </section>
                );
              })
            )}

            {totalPages > 1 && (
              <nav aria-label="Project catalogue pagination" className="flex flex-wrap items-center justify-center gap-2 border-t border-slate-200 pt-8">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => updateParams({ page: currentPage - 1 })}
                  className="btn-outline !px-3 !py-2 text-xs"
                >
                  Previous
                </button>
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {pageNumbers.map((pageNumber) => typeof pageNumber === 'number' ? (
                    <button
                      key={pageNumber}
                      type="button"
                      aria-current={pageNumber === currentPage ? 'page' : undefined}
                      onClick={() => updateParams({ page: pageNumber })}
                      className={`min-w-[2.25rem] rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                        pageNumber === currentPage
                          ? 'border-accent-500 bg-accent-500 text-white'
                          : 'border-slate-300 bg-white text-brand-700 hover:border-accent-400 hover:bg-accent-50 hover:text-accent-700'
                      }`}
                    >
                      {pageNumber}
                    </button>
                  ) : (
                    <span key={pageNumber} className="px-1 text-xs font-bold text-slate-400">…</span>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => updateParams({ page: currentPage + 1 })}
                  className="btn-outline !px-3 !py-2 text-xs"
                >
                  Next
                </button>
              </nav>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Projects;
