import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, BadgeCheck, Eye, Heart, Layers3, Loader2,
  ShoppingCart, Star, Trash2,
} from 'lucide-react';
import PageHero from '../components/ui/PageHero';
import EmptyState from '../components/ui/EmptyState';
import ProjectThumb from '../components/ui/ProjectThumb';
import WishlistHeart from '../components/WishlistHeart';
import { useWishlist } from '../context/WishlistContext';
import { useDomains } from '../context/DomainContext';
import { usePurchaseFlow } from '../hooks/usePurchaseFlow';
import { getDomainsForProject } from '../data/domains';

const Wishlist = () => {
  const { items, count, loading, remove, refresh } = useWishlist();
  const { domains: catalogueDomains } = useDomains();
  const { startCheckout } = usePurchaseFlow();
  const [removingId, setRemovingId] = useState(null);
  const [notice, setNotice] = useState('');
  const noticeTimer = useRef(null);

  useEffect(() => () => {
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
  }, []);

  const showNotice = (message) => {
    setNotice(message);
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(''), 2500);
  };

  const handleRemove = async (project) => {
    setRemovingId(project.id);
    try {
      await remove(project);
      showNotice(`${project.title} was removed from your wishlist.`);
    } catch (error) {
      showNotice(error?.message || 'Could not remove this project. Please try again.');
    } finally {
      setRemovingId(null);
    }
  };

  const handleRetry = async () => {
    try {
      await refresh();
    } catch (error) {
      showNotice(error?.message || 'Could not load your wishlist. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <PageHero
        compact
        eyebrow="Saved for later"
        title="My Wishlist"
        description="Shortlist the IEEE projects you are considering, compare them side by side, and come back when you are ready to buy. Your saved projects stay in your account."
      >
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white backdrop-blur-sm">
            <Heart className="h-4 w-4 fill-rose-400 text-rose-400" />
            {count} {count === 1 ? 'project' : 'projects'} saved
          </span>
          <Link to="/projects" className="btn-primary !px-4 !py-2 text-xs">
            Explore more projects <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </PageHero>

      <div className="container-page py-8 sm:py-10">
        {notice && (
          <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-brand-200 bg-white px-4 py-3 text-xs font-semibold text-brand-800 shadow-sm animate-fadeIn">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice('')} className="text-slate-400 hover:text-brand-700" aria-label="Dismiss message">
              ✕
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-20">
            <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
            <p className="text-xs font-semibold text-slate-500">Loading your saved projects…</p>
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="Your wishlist is empty"
            description="Save projects you like by tapping the heart on any project card. They will be waiting here whenever you return."
            action={
              <Link to="/projects" className="btn-primary !px-5 !py-2.5 text-xs">
                Explore Projects <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
        ) : (
          <>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-black text-brand-900">Saved projects</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Only you can see these projects. Remove any project at any time.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-600 transition-colors hover:border-accent-300 hover:text-accent-700"
              >
                Refresh list
              </button>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((project) => {
                const detailsPath = `/projects/${project.slug || project.id}`;
                const domains = getDomainsForProject(project, catalogueDomains);
                const rating = project.rating;
                const hasRating = rating !== null && rating !== undefined && rating !== '';

                return (
                  <article
                    key={project.id}
                    className="surface surface-hover group flex h-full flex-col overflow-hidden animate-fadeIn"
                  >
                    <div className="relative overflow-hidden border-b border-slate-100">
                      <Link to={detailsPath} aria-label={`View details for ${project.title}`}>
                        <ProjectThumb project={project} />
                      </Link>
                      <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                        <span className="rounded-lg bg-brand-900/90 px-2 py-1 font-mono text-[10px] font-black tracking-wider text-white shadow-sm backdrop-blur-sm">
                          {project.project_code}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-lg bg-white/90 px-2 py-1 text-[10px] font-bold text-brand-800 shadow-sm backdrop-blur-sm">
                          <BadgeCheck className="h-3 w-3 text-accent-600" /> IEEE {project.ieee_year || 2024}
                        </span>
                      </div>
                      <WishlistHeart
                        project={project}
                        className="absolute right-3 top-3 h-8 w-8 rounded-full bg-white/95 shadow-md backdrop-blur-sm hover:scale-110 hover:bg-white"
                      />
                    </div>

                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {domains[0] && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-accent-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent-700">
                            <Layers3 className="h-3 w-3" /> {domains[0].short}
                          </span>
                        )}
                        <span
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500"
                          title={hasRating ? 'Student rating' : 'No rating has been published for this project yet'}
                        >
                          <Star
                            className={`h-3.5 w-3.5 ${hasRating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`}
                          />
                          {hasRating ? `${Number(rating).toFixed(1)} / 5` : 'Not rated yet'}
                        </span>
                      </div>

                      <Link to={detailsPath} className="mt-3 block">
                        <h3 className="text-[15px] font-black leading-snug tracking-tight text-brand-900 transition-colors group-hover:text-accent-700">
                          {project.title}
                        </h3>
                      </Link>

                      <p className="mt-2 line-clamp-2 text-xs leading-6 text-slate-600">
                        {project.short_description}
                      </p>

                      <div className="mt-auto pt-5">
                        <div className="flex items-end justify-between gap-2 border-t border-slate-100 pt-4">
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Project package</p>
                            <div className="flex flex-wrap items-baseline gap-2">
                              <span className={`text-xl font-black ${project.discount ? 'text-emerald-700' : 'text-brand-900'}`}>
                                ₹{Number(project.price || 0).toLocaleString('en-IN')}
                              </span>
                              {project.original_price && Number(project.original_price) > Number(project.price) && (
                                <span className="text-xs text-slate-400 line-through">
                                  ₹{Number(project.original_price).toLocaleString('en-IN')}
                                </span>
                              )}
                              {project.discount?.percent > 0 && (
                                <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-black uppercase text-white">{Math.round(project.discount.percent)}% OFF</span>
                              )}
                            </div>
                            {project.discount && <p className="mt-1 text-[10px] font-bold text-accent-700">{project.discount.name}</p>}
                          </div>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-2">
                          <Link to={detailsPath} className="btn-dark !px-3 !py-2.5 text-[11px]">
                            <Eye className="h-4 w-4" /> View Details
                          </Link>
                          <button
                            type="button"
                            onClick={() => startCheckout(project)}
                            className="btn-primary !px-3 !py-2.5 text-[11px]"
                          >
                            <ShoppingCart className="h-4 w-4" /> Buy Now
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemove(project)}
                          disabled={removingId === project.id}
                          className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-[11px] font-bold text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:cursor-wait disabled:opacity-60"
                        >
                          {removingId === project.id
                            ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            : <Trash2 className="h-3.5 w-3.5" />}
                          {removingId === project.id ? 'Removing…' : 'Remove from wishlist'}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Wishlist;
