import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight, BadgeCheck, Eye, PlayCircle, Sparkles,
  Tag, FileText, Layers3,
} from 'lucide-react';
import VideoModal from './VideoModal';
import ProjectThumb from './ui/ProjectThumb';
import WishlistHeart from './WishlistHeart';
import { usePurchaseFlow } from '../hooks/usePurchaseFlow';
import { useDomains } from '../context/DomainContext';
import { getDomainsForProject } from '../data/domains';
const technologiesOf = (value = '') =>
  value.split(/[\/,]/).map((item) => item.trim()).filter(Boolean).slice(0, 4);
const ProjectCard = ({ project }) => {
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const navigate = useNavigate();
  const { startCheckout } = usePurchaseFlow();
  const { domains: catalogueDomains } = useDomains();
  if (!project) return null;
  const detailsPath = `/projects/${project.slug || project.id}`;
  const liveDiscount = project.discount || null;
  const discountPercent = liveDiscount
    ? Math.round(Number(liveDiscount.percent || 0))
    : (project.original_price && project.original_price > project.price
      ? Math.round(((project.original_price - project.price) / project.original_price) * 100)
      : null);
  const offerValidity = liveDiscount?.end_date
    ? new Date(`${String(liveDiscount.end_date).slice(0, 10)}T00:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
    : null;
  const domains = getDomainsForProject(project, catalogueDomains);
  const techs = technologiesOf(project.technology);
  const handleDemo = () => {
    if (project.demo_video_url) {
      setVideoModalOpen(true);
    } else {
      navigate(`/contact?subject=${encodeURIComponent(`Demo request — ${project.project_code}`)}`);
    }
  };
  return (
    <>
      <article className="surface surface-hover group flex h-full flex-col overflow-hidden">
        {/* Thumbnail with badges */}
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
          {project.is_featured ? (
            <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-lg bg-accent-500 px-2 py-1 text-[10px] font-black uppercase tracking-wide text-white shadow-lg">
              <Sparkles className="h-3 w-3 fill-white/30" /> Featured
            </span>
          ) : null}
          {project.base_paper_url && (
            <a
              href={`/api/projects/${project.id}/base-paper`}
              target="_blank"
              rel="noreferrer"
              title="Download IEEE base paper"
              className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-lg bg-white/90 px-2 py-1 text-[10px] font-bold text-rose-700 shadow-sm backdrop-blur-sm transition-colors hover:bg-white"
            >
              <FileText className="h-3 w-3" /> Base paper
            </a>
          )}
          <WishlistHeart
            project={project}
            className="absolute bottom-3 left-3 h-8 w-8 rounded-full bg-white/95 shadow-md backdrop-blur-sm hover:scale-110 hover:bg-white"
          />
        </div>
        <div className="flex flex-1 flex-col p-5">
          {/* Domain + category */}
          <div className="flex flex-wrap items-center gap-1.5">
            {domains[0] && (
              <span className="inline-flex items-center gap-1 rounded-md bg-accent-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent-700">
                <Layers3 className="h-3 w-3" /> {domains[0].short}
              </span>
            )}
            {project.category_name && (
              <span className="text-[10px] font-semibold text-slate-400">{project.category_name}</span>
            )}
          </div>
          <Link to={detailsPath} className="mt-3 block">
            <h3 className="text-[15px] font-black leading-snug tracking-tight text-brand-900 transition-colors group-hover:text-accent-700">
              {project.title}
            </h3>
          </Link>
          <p className="mt-2 line-clamp-3 text-xs leading-6 text-slate-600">
            {project.short_description}
          </p>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {techs.map((tech) => (
              <span key={tech} className="chip"><Tag className="h-3 w-3 text-accent-500" /> {tech}</span>
            ))}
          </div>
          <div className="mt-auto pt-5">
            <div className="flex items-end justify-between gap-2 border-t border-slate-100 pt-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Project package</p>
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className={`text-xl font-black ${liveDiscount ? 'text-emerald-700' : 'text-brand-900'}`}>
                    ₹{Number(project.price || 0).toLocaleString('en-IN')}
                  </span>
                  {project.original_price && Number(project.original_price) > Number(project.price) && (
                    <span className="text-xs text-slate-400 line-through">
                      ₹{Number(project.original_price).toLocaleString('en-IN')}
                    </span>
                  )}
                  {discountPercent > 0 && (
                    <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-black uppercase text-white">
                      {discountPercent}% OFF
                    </span>
                  )}
                </div>
                {liveDiscount && (
                  <p className="mt-1 text-[10px] font-bold text-accent-700">
                    {liveDiscount.name}{offerValidity ? ` · Valid till ${offerValidity}` : ''}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => startCheckout(project)}
                className="text-[11px] font-bold text-accent-700 underline-offset-4 hover:underline"
              >
                Buy Now
              </button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link to={detailsPath} className="btn-dark !px-3 !py-2.5 text-[11px]">
                <Eye className="h-4 w-4" /> View Details
              </Link>
              <button type="button" onClick={handleDemo} className="btn-outline !px-3 !py-2.5 text-[11px]">
                <PlayCircle className="h-4 w-4 text-accent-600" /> Watch Demo
              </button>
            </div>
            <Link
              to={detailsPath}
              className="mt-3 flex items-center justify-center gap-1 text-[11px] font-bold text-brand-600 hover:text-accent-700"
            >
              View full project report <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </article>
      <VideoModal
        isOpen={videoModalOpen}
        onClose={() => setVideoModalOpen(false)}
        videoUrl={project.demo_video_url}
        title={project.title}
      />
    </>
  );
};
export default ProjectCard;
