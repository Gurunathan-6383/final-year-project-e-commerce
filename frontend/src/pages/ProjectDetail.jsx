import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { projectsAPI } from '../services/api';
import VideoModal from '../components/VideoModal';
import { usePurchaseFlow } from '../hooks/usePurchaseFlow';
import ProjectCard from '../components/ProjectCard';
import ProjectReviews from '../components/ProjectReviews';
import EmptyState from '../components/ui/EmptyState';
import { BRAND } from '../data/site';
import { useDomains } from '../context/DomainContext';
import { getDomainSlug, getDomainsForProject } from '../data/domains';
import { FALLBACK_PROJECTS } from '../data/fallbackProjects';
import {
  FileText, PlayCircle, ShoppingBag, CheckCircle2,
  Tag, Calendar, ArrowRight, Cpu, HardDrive, Terminal,
  AlertCircle, Share2, Check, ChevronRight, Loader2,
  Layers3, Target, GitBranch, Workflow, Boxes, AppWindow,
  Lightbulb, MonitorPlay, BadgeCheck, Sparkles, Mail,
  MessageCircle, Phone, Star,
} from 'lucide-react';

const TABS = [
  { id: 'overview', label: 'Overview', icon: FileText },
  { id: 'design', label: 'System Design', icon: Workflow },
  { id: 'modules', label: 'Modules & Stack', icon: Boxes },
  { id: 'requirements', label: 'Requirements', icon: HardDrive },
  { id: 'media', label: 'Media', icon: MonitorPlay },
  { id: 'reviews', label: 'Reviews', icon: Star },
  { id: 'pricing', label: 'Pricing & Enquiry', icon: ShoppingBag },
];

const asList = (value) => {
  if (Array.isArray(value)) return value;
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [value];
  } catch {
    return String(value).split(/\n|;/).map((item) => item.trim()).filter(Boolean);
  }
};

const technologiesOf = (value = '') =>
  value.split(/[\/,;]/).map((item) => item.trim()).filter(Boolean);

const uploadUrl = (value = '') =>
  value.startsWith('/uploads/') ? value : `/uploads/${String(value).replace(/^\/+/, '')}`;

const DetailSection = ({ id, icon: Icon, title, children, empty }) => (
  <section id={id} className="scroll-mt-32 border-b border-slate-100 py-7 last:border-0">
    <div className="mb-4 flex items-center gap-2.5">
      <span className="rounded-lg bg-accent-50 p-2 text-accent-700"><Icon className="h-4 w-4" /></span>
      <h3 className="text-base font-black text-brand-900 sm:text-lg">{title}</h3>
    </div>
    {children}
    {empty && (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-4 text-xs text-slate-500">
        {empty}
      </div>
    )}
  </section>
);

const TextBlock = ({ children, tone = 'plain' }) => {
  const tones = {
    plain: 'text-sm leading-7 text-slate-600',
    amber: 'rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm leading-7 text-amber-950',
  };
  return <p className={`whitespace-pre-line ${tones[tone]}`}>{children}</p>;
};

const ProjectDetail = () => {
  const { identifier } = useParams();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const { startCheckout } = usePurchaseFlow();
  const { domains: catalogueDomains } = useDomains();

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      setActiveTab('overview');
      try {
        const timeout = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Project request timed out')), 8000)
        );
        const response = await Promise.race([projectsAPI.getDetails(identifier), timeout]);
        const local = FALLBACK_PROJECTS.find(
          (item) => item.slug === identifier || item.project_code === identifier || String(item.id) === String(identifier)
        );
        if (mounted) setProject(response.data?.project || local || null);
      } catch (error) {
        const local = FALLBACK_PROJECTS.find(
          (item) => item.slug === identifier || item.project_code === identifier || String(item.id) === String(identifier)
        );
        if (mounted) setProject(local || null);
        console.warn('Project detail loaded from offline catalogue:', error?.message);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, [identifier]);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(false);
    }
  };

  const modules = useMemo(() => asList(project?.modules), [project]);
  const features = useMemo(() => asList(project?.key_features), [project]);
  const technologies = useMemo(() => technologiesOf(project?.technology), [project]);
  const domains = useMemo(
    () => getDomainsForProject(project || {}, catalogueDomains),
    [project, catalogueDomains]
  );
  const screenshots = useMemo(
    () => (project?.files || []).filter((file) => file.file_type === 'screenshot' && file.is_public),
    [project]
  );

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-accent-600" />
        <p className="text-xs font-semibold text-slate-500">Preparing the complete project report...</p>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="container-page py-20 text-center">
        <EmptyState
          icon={AlertCircle}
          title="Project not found"
          description="The requested project ID or slug is not in the current catalogue."
          action={<Link to="/projects" className="btn-primary text-xs">Back to projects</Link>}
        />
      </div>
    );
  }

  const liveDiscount = project.discount || null;
  const discountPercent = liveDiscount
    ? Math.round(Number(liveDiscount.percent || 0))
    : (project.original_price && project.original_price > project.price
      ? Math.round(((project.original_price - project.price) / project.original_price) * 100)
      : null);
  const offerValidity = liveDiscount?.end_date
    ? new Date(`${String(liveDiscount.end_date).slice(0, 10)}T00:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    : null;

  const tabContent = {
    overview: (
      <>
        <DetailSection id="section-overview" icon={FileText} title="Project Overview">
          <TextBlock>{project.introduction || project.short_description}</TextBlock>
          {project.short_description && project.introduction && (
            <p className="mt-3 text-sm font-semibold text-brand-700">{project.short_description}</p>
          )}
        </DetailSection>

        <DetailSection id="section-abstract" icon={FileText} title="Abstract">
          <TextBlock>{project.abstract || 'No abstract has been recorded for this project yet.'}</TextBlock>
        </DetailSection>

        <DetailSection id="section-problem" icon={AlertCircle} title="Problem Statement">
          <TextBlock tone="amber">
            {project.problem_statement || 'A separate problem statement has not been attached to this project record.'}
          </TextBlock>
        </DetailSection>

        <DetailSection id="section-objectives" icon={Target} title="Project Objectives">
          {features.length ? (
            <ul className="grid gap-2 sm:grid-cols-2">
              {features.map((feature, index) => (
                <li key={`${feature}-${index}`} className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs leading-6 text-slate-700">
                  <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-accent-600" /> {feature}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">No separate objectives list has been attached; the recorded key features are shown above where available.</p>
          )}
        </DetailSection>

        <DetailSection id="section-output" icon={MonitorPlay} title="Expected Output">
          {features.length ? (
            <p className="text-sm leading-7 text-slate-600">
              The recorded project features describe the intended output: {features.slice(0, 3).join('; ')}.
            </p>
          ) : (
            <p className="text-sm leading-7 text-slate-600">{project.short_description}</p>
          )}
        </DetailSection>
      </>
    ),

    design: (
      <>
        <DetailSection id="section-existing" icon={AlertCircle} title="Existing System">
          <TextBlock>
            {project.existing_system || 'No separate existing-system description has been attached to this record.'}
          </TextBlock>
        </DetailSection>

        <DetailSection id="section-proposed" icon={Lightbulb} title="Proposed System">
          <TextBlock>
            {project.proposed_system || project.short_description || 'No separate proposed-system description has been attached to this record.'}
          </TextBlock>
        </DetailSection>

        <DetailSection id="section-methodology" icon={GitBranch} title="Methodology">
          {modules.length ? (
            <ol className="space-y-2">
              {modules.map((module, index) => (
                <li key={`${module}-${index}`} className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-800 text-[10px] font-black text-white">{index + 1}</span>
                  <span className="text-sm leading-6 text-slate-700">{module}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-slate-500">The methodology is documented in the project report accompanying this record.</p>
          )}
        </DetailSection>

        <DetailSection id="section-architecture" icon={Workflow} title="System Architecture">
          {modules.length ? (
            <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-5">
              <div className="mx-auto mb-5 max-w-md rounded-xl border border-accent-200 bg-accent-50 px-4 py-3 text-center text-xs font-black text-accent-800">
                {project.title}
              </div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {modules.map((module, index) => (
                  <div key={`${module}-${index}`} className="relative rounded-xl border border-slate-200 bg-white px-3 py-3 text-center text-[11px] font-semibold leading-5 text-brand-800 shadow-sm">
                    <span className="mb-1 block font-mono text-[10px] text-accent-600">M{index + 1}</span>
                    {module}
                  </div>
                ))}
              </div>
              <p className="mt-5 text-center text-[11px] text-slate-500">
                Module flow derived from the recorded project modules. Detailed diagrams are included in the project documentation.
              </p>
            </div>
          ) : (
            <p className="text-sm text-slate-500">Architecture diagrams are supplied with the complete project documentation.</p>
          )}
        </DetailSection>
      </>
    ),

    modules: (
      <>
        <DetailSection id="section-modules" icon={Boxes} title="Modules and Their Explanations">
          <div className="grid gap-3 sm:grid-cols-2">
            {modules.map((module, index) => (
              <div key={`${module}-${index}`} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="mb-2 flex items-center gap-2">
                  <span className="rounded-md bg-brand-900 px-2 py-0.5 font-mono text-[10px] font-bold text-white">M{index + 1}</span>
                  <h4 className="text-xs font-bold text-brand-900">{module}</h4>
                </div>
                <p className="text-[11px] leading-6 text-slate-500">
                  Recorded as a functional module of this project. Its detailed explanation is provided in the project report.
                </p>
              </div>
            ))}
          </div>
        </DetailSection>

        <DetailSection id="section-technologies" icon={Cpu} title="Technologies and Tools Used">
          <div className="flex flex-wrap gap-2">
            {technologies.map((tech) => (
              <span key={tech} className="inline-flex items-center gap-1.5 rounded-lg border border-accent-200 bg-accent-50 px-3 py-1.5 text-xs font-bold text-accent-800">
                <Tag className="h-3.5 w-3.5" /> {tech}
              </span>
            ))}
          </div>
        </DetailSection>

        <DetailSection id="section-advantages" icon={Sparkles} title="Advantages and Applications">
          {features.length ? (
            <ul className="grid gap-2 sm:grid-cols-2">
              {features.map((feature, index) => (
                <li key={`${feature}-${index}`} className="flex items-start gap-2 rounded-xl bg-emerald-50/60 p-3 text-xs leading-6 text-emerald-950">
                  <BadgeCheck className="mt-1 h-4 w-4 shrink-0 text-emerald-600" /> {feature}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">No separate advantages list has been attached to this record.</p>
          )}
          {domains.length > 0 && (
            <p className="mt-4 text-xs leading-6 text-slate-500">
              Domain: {domains.map((domain) => domain.name).join(' · ')}.
            </p>
          )}
        </DetailSection>
      </>
    ),

    requirements: (
      <>
        <DetailSection id="section-software" icon={Terminal} title="Software Requirements">
          <TextBlock>
            {project.software_requirements || 'Software prerequisites are not recorded separately; the technology stack below lists the attached tools and frameworks.'}
          </TextBlock>
        </DetailSection>

        <DetailSection id="section-hardware" icon={HardDrive} title="Hardware Requirements">
          <TextBlock>
            {project.hardware_requirements || 'No dedicated hardware requirements have been attached to this project record.'}
          </TextBlock>
        </DetailSection>

        <DetailSection id="section-implementation" icon={Layers3} title="Implementation Details">
          <div className="space-y-3 text-sm leading-7 text-slate-600">
            <p><strong className="text-brand-900">Technology stack:</strong> {project.technology}</p>
            <p><strong className="text-brand-900">Implementation modules:</strong> {modules.length ? modules.join(' → ') : 'Not separately recorded for this project.'}</p>
            <p><strong className="text-brand-900">Development environment:</strong> {project.software_requirements || 'Not separately recorded for this project.'}</p>
          </div>
        </DetailSection>

        <DetailSection id="section-availability" icon={FileText} title="Project Resources">
          <div className="flex flex-wrap gap-2">
            {project.base_paper_url && (
              <a href={`/api/projects/${project.id}/base-paper`} target="_blank" rel="noreferrer" className="btn-outline !py-2 text-xs">
                <FileText className="h-4 w-4 text-rose-600" /> Download IEEE base paper
              </a>
            )}
            <Link to="/contact" className="btn-outline !py-2 text-xs">
              <AppWindow className="h-4 w-4" /> Request source code & report
            </Link>
          </div>
        </DetailSection>
      </>
    ),

    media: (
      <>
        <DetailSection id="section-screenshots" icon={AppWindow} title="Screenshots and Project Images">
          {screenshots.length ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {screenshots.map((file) => (
                <div key={file.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <img src={uploadUrl(file.file_path)} alt={file.file_name} className="aspect-video w-full object-cover" loading="lazy" />
                  <p className="p-2 text-[11px] font-semibold text-slate-600">{file.file_name}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm leading-7 text-slate-500">
              Screenshots are not attached to this record. Request the visual walkthrough with your enquiry and our team will share the available project images.
            </p>
          )}
        </DetailSection>

        <DetailSection id="section-demo" icon={PlayCircle} title="Demo Video">
          {project.demo_video_url ? (
            <button type="button" onClick={() => setVideoModalOpen(true)} className="group relative flex w-full items-center justify-center overflow-hidden rounded-2xl bg-brand-900 py-14 text-white">
              <span className="absolute inset-0 opacity-20 [background-image:linear-gradient(to_right,white_1px,transparent_1px),linear-gradient(to_bottom,white_1px,transparent_1px)] [background-size:32px_32px]" />
              <span className="relative flex flex-col items-center gap-3">
                <span className="rounded-full bg-accent-500 p-4 transition-transform group-hover:scale-110"><PlayCircle className="h-7 w-7" /></span>
                <span className="text-sm font-bold">Watch the project demonstration</span>
              </span>
            </button>
          ) : (
            <p className="text-sm text-slate-500">No demo video is linked to this project record yet.</p>
          )}
        </DetailSection>
      </>
    ),

    reviews: (
      <DetailSection id="section-reviews" icon={Star} title="Student Reviews & Ratings">
        <ProjectReviews identifier={identifier} />
      </DetailSection>
    ),

    pricing: (
      <>
        <DetailSection id="section-pricing" icon={ShoppingBag} title="Project Pricing">
          <div className="flex flex-wrap items-end gap-4 rounded-2xl border border-accent-200 bg-accent-50/60 p-5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-accent-800">Complete project package</p>
              <p className="mt-1 text-3xl font-black text-brand-900">
                <span className={liveDiscount ? 'text-emerald-700' : ''}>₹{Number(project.price || 0).toLocaleString('en-IN')}</span>
                {project.original_price && Number(project.original_price) > Number(project.price) && (
                  <span className="ml-3 text-base font-semibold text-slate-400 line-through">
                    ₹{Number(project.original_price).toLocaleString('en-IN')}
                  </span>
                )}
              </p>
              {liveDiscount && (
                <p className="mt-1 text-[11px] font-bold text-accent-700">
                  {liveDiscount.name}{offerValidity ? ` · Valid till ${offerValidity}` : ''}
                </p>
              )}
            </div>
            {discountPercent > 0 && <span className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-black uppercase text-white">{discountPercent}% OFF</span>}
            <button type="button" onClick={() => startCheckout(project)} className="btn-primary ml-auto text-xs">
              <ShoppingBag className="h-4 w-4" /> Buy Now
            </button>
          </div>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {['Executable source code', 'IEEE base paper reference', 'Project report & documentation', 'Installation guidance'].map((item) => (
              <li key={item} className="flex items-center gap-2 text-xs text-slate-600">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" /> {item}
              </li>
            ))}
          </ul>
        </DetailSection>

        <DetailSection id="section-enquiry" icon={Mail} title="Enquiry and Contact Options">
          <div className="grid gap-3 sm:grid-cols-3">
            <Link to={`/contact?subject=${encodeURIComponent(`Enquiry — ${project.project_code}`)}`} className="btn-dark !py-3 text-xs">
              <Mail className="h-4 w-4" /> Send an enquiry
            </Link>
            <a href={`https://wa.me/${BRAND.whatsapp}`} target="_blank" rel="noreferrer" className="btn-outline !py-3 text-xs">
              <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
            </a>
            <a href={`tel:${BRAND.phone}`} className="btn-outline !py-3 text-xs">
              <Phone className="h-4 w-4" /> Call {BRAND.phone}
            </a>
          </div>
          <p className="mt-4 text-xs text-slate-500">
            Include the project ID <strong className="font-mono text-brand-900">{project.project_code}</strong> in your message for a faster response.
          </p>
        </DetailSection>
      </>
    ),
  };

  return (
    <div className="font-sans">
      {/* Breadcrumb */}
      <div className="container-page pt-6">
        <nav className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
          <Link to="/" className="hover:text-accent-700">Home</Link>
          <ChevronRight className="h-3 w-3" />
          <Link to="/projects" className="hover:text-accent-700">Projects</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="font-bold text-brand-800">{project.project_code}</span>
        </nav>
      </div>

      {/* Hero */}
      <div className="container-page pt-6">
        <div className="relative overflow-hidden rounded-3xl bg-brand-950 p-6 text-white shadow-xl sm:p-10">
          <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-accent-500/20 blur-3xl" />
          <div className="relative grid gap-8 lg:grid-cols-[1fr_20rem]">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-accent-500 px-3 py-1 font-mono text-xs font-black tracking-wider text-white">{project.project_code}</span>
                <span className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-slate-200">
                  <Calendar className="h-3 w-3 text-accent-400" /> IEEE {project.ieee_year || 2024}
                </span>
                <span className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-slate-200">{project.category_name}</span>
                {Number(project.reviews_count) > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-amber-400/15 px-2.5 py-1 text-[11px] font-bold text-amber-300">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {Number(project.rating || 0).toFixed(1)} ({project.reviews_count})
                  </span>
                )}
                {project.is_featured && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-amber-400/20 px-2.5 py-1 text-[11px] font-bold text-amber-300">
                    <Sparkles className="h-3 w-3" /> Featured
                  </span>
                )}
              </div>
              <h1 className="mt-5 text-2xl font-black leading-tight tracking-tight text-white sm:text-3xl lg:text-4xl">
                {project.title}
              </h1>
              <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-300">{project.short_description}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {domains.map((domain) => (
                  <Link key={domain.id} to={`/projects?domain=${getDomainSlug(domain)}`} className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-semibold text-slate-200 hover:border-accent-400 hover:text-accent-300">
                    {domain.name}
                  </Link>
                ))}
              </div>
              <div className="mt-6 flex flex-wrap gap-2">
                {project.base_paper_url && (
                  <a href={`/api/projects/${project.id}/base-paper`} target="_blank" rel="noreferrer" className="btn-ghost-light !py-2 text-xs">
                    <FileText className="h-4 w-4 text-rose-400" /> Base paper
                  </a>
                )}
                {project.demo_video_url && (
                  <button type="button" onClick={() => setVideoModalOpen(true)} className="btn-ghost-light !py-2 text-xs">
                    <PlayCircle className="h-4 w-4 text-accent-400" /> Watch demo
                  </button>
                )}
                <button type="button" onClick={handleShare} className="btn-ghost-light !py-2 text-xs">
                  {copiedLink ? <Check className="h-4 w-4 text-emerald-400" /> : <Share2 className="h-4 w-4" />}
                  {copiedLink ? 'Link copied' : 'Share'}
                </button>
              </div>
            </div>

            <aside className="rounded-2xl bg-white p-5 text-brand-800 shadow-2xl">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Package price</p>
              <p className="mt-1 text-3xl font-black text-brand-900">
                <span className={liveDiscount ? 'text-emerald-700' : ''}>₹{Number(project.price || 0).toLocaleString('en-IN')}</span>
              </p>
              {project.original_price && Number(project.original_price) > Number(project.price) && (
                <p className="text-xs text-slate-400 line-through">₹{Number(project.original_price).toLocaleString('en-IN')}</p>
              )}
              {liveDiscount && discountPercent > 0 && (
                <div className="mt-2 inline-flex rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-black uppercase text-white">{discountPercent}% OFF</div>
              )}
              {liveDiscount && (
                <p className="mt-1 text-[10px] font-bold text-accent-700">{liveDiscount.name}{offerValidity ? ` · Valid till ${offerValidity}` : ''}</p>
              )}
              <div className="mt-4 rounded-xl bg-slate-50 p-3 text-[11px] leading-6 text-slate-600">
                <p className="font-bold text-brand-900">Technology stack</p>
                {project.technology}
              </div>
              <button type="button" onClick={() => startCheckout(project)} className="btn-primary mt-4 w-full !py-3 text-xs">
                <ShoppingBag className="h-4 w-4" /> Buy Now
              </button>
              <Link to="/contact" className="mt-2 block text-center text-[11px] font-bold text-brand-600 hover:text-accent-700">
                Need guidance before buying? Contact us
              </Link>
            </aside>
          </div>
        </div>
      </div>

      {/* Section tabs */}
      <div className="container-page sticky top-[74px] z-30 mt-8 border-b border-slate-200 bg-slate-50/95 backdrop-blur-sm">
        <div className="scrollbar-none flex gap-1 overflow-x-auto">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex shrink-0 items-center gap-1.5 border-b-2 px-4 py-3.5 text-xs font-bold transition-colors ${
                  activeTab === tab.id
                    ? 'border-accent-500 text-accent-700'
                    : 'border-transparent text-slate-500 hover:text-brand-800'
                }`}
              >
                <Icon className="h-4 w-4" /> {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab content */}
      <div className="container-page py-8">
        <div className="surface px-5 py-2 sm:px-8">
          <div key={activeTab} className="animate-fadeIn">{tabContent[activeTab]}</div>
        </div>
      </div>

      {/* Related projects — API rows are lean, so carry over the parent category context */}
      {project.relatedProjects?.length > 0 && (
        <div className="container-page border-t border-slate-200 py-12">
          <SectionRelated
            category={project.category_name}
            categorySlug={project.category_slug}
            projects={project.relatedProjects.map((item) => ({
              ...item,
              category_name: item.category_name || project.category_name,
              category_slug: item.category_slug || project.category_slug,
              is_featured: item.is_featured ?? false,
            }))}
          />
        </div>
      )}

      <VideoModal isOpen={videoModalOpen} onClose={() => setVideoModalOpen(false)} videoUrl={project.demo_video_url} title={project.title} />
    </div>
  );
};

const SectionRelated = ({ category, categorySlug, projects }) => (
  <section>
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-xl font-black text-brand-900">More in {category}</h2>
      <Link to={`/projects?category=${categorySlug}`} className="inline-flex items-center gap-1 text-xs font-bold text-accent-700 hover:underline">
        View all in this category <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {projects.map((item) => <ProjectCard key={item.id} project={item} />)}
    </div>
  </section>
);

export default ProjectDetail;
