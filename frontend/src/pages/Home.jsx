import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { projectsAPI, servicesAPI } from '../services/api';
import ProjectCard from '../components/ProjectCard';
import ServiceCard from '../components/ServiceCard';
import Logo from '../components/ui/Logo';
import SectionHeading from '../components/ui/SectionHeading';
import { useDomains } from '../context/DomainContext';
import { getDomainIconName, getDomainSlug } from '../data/domains';
import { FALLBACK_CATEGORIES, FALLBACK_PROJECTS } from '../data/fallbackProjects';
import { normalizeService } from '../data/services';
import { ARTICLES, getJournal } from '../data/publications';
import { BRAND, getStats } from '../data/site';
import teamImage from '../assets/brand/s3prz-team.jpg';
import {
  ArrowRight, Sparkles, ShieldCheck, CheckCircle2, Phone,
  Users, BookOpen, Star, Layers, Zap, Code2, GraduationCap,
  FolderGit2, Brain, Cpu, Wifi, Globe, Smartphone, Cloud,
  BarChart3, Microchip, Network, Mail,
} from 'lucide-react';

const DOMAIN_ICONS = { Brain, Cpu, Wifi, Globe, Smartphone, Cloud, ShieldCheck, BarChart3, Microchip, Zap, Network, Layers };

const FALLBACK_SERVICES = [
  {
    id: 1,
    slug: 's3-development',
    title: 'S3 Development',
    icon: 'Code',
    tagline: 'End-to-end digital product engineering',
    short_description: 'Web platforms, custom software, mobile apps and cloud solutions built with production-grade architectures.',
    features: ['Website & web application development', 'Custom enterprise software', 'Android & iOS mobile applications', 'Cloud, DevOps & API integrations'],
  },
  {
    id: 2,
    slug: 's3-academy',
    title: 'S3 Academy',
    icon: 'GraduationCap',
    tagline: 'Career-focused technology training',
    short_description: 'Job-oriented programmes, live coding labs and real-time project experience led by industry mentors.',
    features: ['Full-stack development training', 'Data science, AI & ML programmes', 'Embedded systems & IoT labs', 'Placement-ready project portfolios'],
  },
  {
    id: 3,
    slug: 's3-project-assistance',
    title: 'S3 Project Assistance',
    icon: 'FolderGit2',
    tagline: 'Verified IEEE project guidance',
    short_description: 'Complete executable projects, base papers, documentation and viva preparation for engineering scholars.',
    features: ['IEEE 2024–2025 verified projects', 'Source code, reports & presentations', 'Remote installation support', 'Viva-voce question preparation'],
  },
];

const advantages = [
  { icon: Code2, title: 'Execution-ready source code', text: 'Clean, commented and tested code with database scripts and setup guidance.' },
  { icon: BookOpen, title: 'Authentic research papers', text: 'IEEE base papers and references that satisfy university review committees.' },
  { icon: ShieldCheck, title: 'Complete documentation', text: 'Synopsis, system design, diagrams, testing notes and presentation decks.' },
  { icon: Users, title: 'One-to-one mentorship', text: 'Senior mentors explain architecture, modules and probable viva questions.' },
  { icon: Layers, title: 'Domain-wide coverage', text: 'Engineering domains with projects matched to your specialization.' },
  { icon: Zap, title: 'Transparent process', text: 'Clear pricing, UPI verification and responsive support at every step.' },
];

const Home = () => {
  const { settings } = useAuth();
  const { domains } = useDomains();
  const [services, setServices] = useState(FALLBACK_SERVICES);
  const [featuredProjects, setFeaturedProjects] = useState(FALLBACK_PROJECTS.filter((p) => p.is_featured).slice(0, 3));
  const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
  const [testimonials, setTestimonials] = useState([]);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const [serviceRes, projectRes, categoryRes, testimonialRes] = await Promise.all([
          servicesAPI.getAll(),
          projectsAPI.getFeatured(),
          projectsAPI.getCategories(),
          servicesAPI.getTestimonials(),
        ]);
        if (!mounted) return;
        if (serviceRes.data?.success && serviceRes.data.services?.length) setServices(serviceRes.data.services.map(normalizeService));
        if (projectRes.data?.success && projectRes.data.projects?.length) setFeaturedProjects(projectRes.data.projects.slice(0, 3));
        if (categoryRes.data?.success && categoryRes.data.categories?.length) setCategories(categoryRes.data.categories);
        if (testimonialRes.data?.success) setTestimonials(testimonialRes.data.testimonials || []);
      } catch (error) {
        console.warn('Home page is showing cached catalogue content:', error?.message);
      }
    };
    load();
    return () => { mounted = false; };
  }, []);

  const projectCount = useMemo(
    () => categories.reduce((total, category) => total + (Number(category.project_count) || 0), 0),
    [categories]
  );

  return (
    <div className="font-sans">
      {/* Hero */}
      <section className="relative overflow-hidden bg-brand-950 text-white">
        <div className="pointer-events-none absolute -left-24 top-10 h-96 w-96 rounded-full bg-accent-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-accent-400/10 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 opacity-[0.05] [background-image:linear-gradient(to_right,white_1px,transparent_1px),linear-gradient(to_bottom,white_1px,transparent_1px)] [background-size:56px_56px]" />

        <div className="container-page relative z-10 grid items-center gap-12 py-16 sm:py-20 lg:grid-cols-[1.15fr_0.85fr] lg:py-24">
          <div>
            <span className="eyebrow-light">
              <Sparkles className="h-3.5 w-3.5" /> {settings.hero_badge || 'Research-led guidance since 2015'}
            </span>
            <h1 className="mt-6 text-4xl font-black leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Research, projects and <span className="text-accent-400">publication support</span> that move you forward.
            </h1>
            <p className="mt-6 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">
              {BRAND.name} brings verified IEEE engineering projects, scholarly publication guidance, software development and career-focused training under one trusted roof.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/projects" className="btn-primary !px-7 !py-3.5">
                Explore projects <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/services" className="btn-ghost-light !px-7 !py-3.5">
                Our services
              </Link>
            </div>
            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-[11px] text-slate-400">
              <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-emerald-400" /> Verified research references</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-accent-400" /> Execution support</span>
              <span className="flex items-center gap-1.5"><BookOpen className="h-4 w-4 text-blue-400" /> Publication guidance</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-lg">
            <div className="absolute -inset-4 rounded-[2rem] bg-accent-500/10 blur-2xl" />
            <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-white p-6 shadow-2xl sm:p-8">
              <div className="flex items-center justify-between gap-4">
                <Logo height={52} />
                <span className="rounded-full bg-accent-50 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-accent-700">Official brand</span>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-3">
                {[
                  { icon: FolderGit2, label: 'Projects', value: `${projectCount || '1500+'} live` },
                  { icon: BookOpen, label: 'Domains', value: domains.length ? `${domains.length} areas` : '—' },
                  { icon: Users, label: 'Students', value: '5,000+' },
                  { icon: Sparkles, label: 'Support', value: '15+ years' },
                ].map(({ icon: Icon, label, value }) => (
                  <div key={label} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <Icon className="h-5 w-5 text-accent-600" />
                    <p className="mt-2 text-sm font-black text-brand-900">{value}</p>
                    <p className="text-[10px] font-semibold text-slate-500">{label}</p>
                  </div>
                ))}
              </div>
              <div className="mt-6 flex items-center gap-3 rounded-xl bg-brand-900 p-3 text-white">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-white/10">
                  <img src={teamImage} alt="S3-PRZ research team" className="h-full w-full object-cover" />
                </div>
                <div>
                  <p className="text-xs font-bold">Mentored by research professionals</p>
                  <p className="text-[10px] text-slate-400">Guidance from topic selection to viva defence</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="container-page pb-14">
          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-lg sm:grid-cols-4 sm:gap-0 sm:p-5">
            {getStats(domains.length).map((stat, index) => (
              <div key={stat.label} className={`px-3 py-2 text-center sm:border-l sm:border-white/10 ${index === 0 ? 'sm:border-l-0' : ''}`}>
                <p className="text-xl font-black text-white sm:text-2xl">{stat.value}</p>
                <p className="mt-1 text-[10px] text-slate-400 sm:text-xs">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Divisions */}
      <section className="container-page py-16 sm:py-20" id="services-section">
        <SectionHeading
          eyebrow="What we do"
          title="Three divisions, one research-focused team"
          description="From enterprise software to academic project guidance and scholarly publication support, every service is delivered with the same attention to detail."
          action={<Link to="/services" className="btn-outline !py-2 text-xs">View all services <ArrowRight className="h-3.5 w-3.5" /></Link>}
        />
        <div className="grid gap-6 md:grid-cols-3">
          {services.map((service) => <ServiceCard key={service.id} service={service} />)}
        </div>
      </section>

      {/* Domains */}
      <section className="border-y border-slate-200 bg-white py-16 sm:py-20">
        <div className="container-page">
          <SectionHeading
            eyebrow="Engineering domains"
            title="Find the right field for your research"
            description="Every project keeps its original category while being organised into clear, searchable domains."
            align="center"
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            {domains.map((domain) => {
              const Icon = DOMAIN_ICONS[getDomainIconName(domain)] || Layers;
              return (
                <Link key={domain.id} to={`/projects?domain=${getDomainSlug(domain)}`} className="group flex flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 text-center transition-all hover:-translate-y-1 hover:border-accent-300 hover:bg-accent-50 hover:shadow-lg">
                  <Icon className="h-6 w-6 text-accent-600 transition-transform group-hover:scale-110" />
                  <span className="text-[11px] font-bold leading-snug text-brand-800">{domain.name}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured projects */}
      <section className="container-page py-16 sm:py-20">
        <SectionHeading
          eyebrow="Featured research projects"
          title="Ready-to-present IEEE projects"
          description="Complete with source code, base papers, documentation and guided execution support."
          action={<Link to="/projects" className="btn-outline !py-2 text-xs">Browse catalogue <ArrowRight className="h-3.5 w-3.5" /></Link>}
        />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featuredProjects.map((project) => <ProjectCard key={project.id} project={project} />)}
        </div>
      </section>

      {/* Why S3-PRZ + team image */}
      <section className="bg-brand-900 py-16 text-white sm:py-20">
        <div className="container-page grid items-center gap-12 lg:grid-cols-[0.85fr_1.15fr]">
          <div>
            <span className="eyebrow-light">Why scholars choose us</span>
            <h2 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">Support that continues after delivery</h2>
            <p className="mt-4 text-sm leading-7 text-slate-300">
              We focus on helping you understand and defend your work — not just handing over files. Every project is explained, documented and mapped to its research source.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {advantages.map(({ icon: Icon, title, text }) => (
                <div key={title} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <Icon className="h-5 w-5 text-accent-400" />
                  <h3 className="mt-3 text-xs font-black">{title}</h3>
                  <p className="mt-1.5 text-[11px] leading-6 text-slate-400">{text}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="relative">
            <div className="absolute -inset-3 rounded-3xl bg-accent-500/10 blur-2xl" />
            <img src={teamImage} alt="S3-PRZ research and development team" className="relative aspect-[4/3] w-full rounded-3xl border border-white/10 object-cover shadow-2xl" loading="lazy" />
          </div>
        </div>
      </section>

      {/* Publications preview */}
      <section className="container-page py-16 sm:py-20">
        <SectionHeading
          eyebrow="Research & publications"
          title="Scholarship that reaches readers"
          description="Peer-reviewed articles and IEEE project papers catalogued for discovery and citation."
          action={<Link to="/publications" className="btn-outline !py-2 text-xs">View publications <ArrowRight className="h-3.5 w-3.5" /></Link>}
        />
        <div className="grid gap-4 md:grid-cols-3">
          {ARTICLES.slice(0, 3).map((article) => (
            <Link key={article.id} to="/publications" className="surface surface-hover flex flex-col p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="chip">{getJournal(article.journalId)?.abbreviation} · {article.year}</span>
                <span className="text-[10px] font-semibold text-slate-400">Vol. {article.volume}, Issue {article.issue}</span>
              </div>
              <h3 className="mt-4 text-sm font-black leading-snug text-brand-900">{article.title}</h3>
              <p className="mt-2 line-clamp-3 text-xs leading-6 text-slate-600">{article.abstract}</p>
              <p className="mt-auto pt-4 text-[11px] font-bold text-accent-700">Read record <ArrowRight className="inline h-3 w-3" /></p>
            </Link>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      {testimonials.length > 0 && (
        <section className="bg-white py-16 sm:py-20">
          <div className="container-page">
            <SectionHeading eyebrow="Student voices" title="Feedback from scholars we have guided" align="center" />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {testimonials.slice(0, 4).map((testimonial) => (
                <div key={testimonial.id} className="surface flex flex-col p-5">
                  <div className="flex gap-0.5 text-amber-400">
                    {[...Array(testimonial.rating || 5)].map((_, index) => <Star key={index} className="h-3.5 w-3.5 fill-amber-400" />)}
                  </div>
                  <p className="mt-3 text-xs italic leading-6 text-slate-600">“{testimonial.comment}”</p>
                  <div className="mt-auto border-t border-slate-100 pt-4">
                    <p className="text-xs font-black text-brand-900">{testimonial.student_name}</p>
                    <p className="text-[10px] text-accent-700">{testimonial.course_or_project}</p>
                    <p className="text-[10px] text-slate-400">{testimonial.college}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="container-page py-16 sm:py-20">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-900 via-brand-800 to-brand-950 p-8 text-white sm:p-12">
          <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-accent-500/20 blur-3xl" />
          <div className="relative flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div className="max-w-2xl">
              <span className="eyebrow-light">Need guidance?</span>
              <h2 className="mt-4 text-2xl font-black sm:text-3xl">Let's shape your next research milestone together.</h2>
              <p className="mt-3 text-sm leading-7 text-slate-300">
                Discuss a project topic, publication requirement or training programme with a senior advisor.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <a href={`tel:${settings.contact_phone || BRAND.phone}`} className="btn-primary !py-3 text-xs">
                <Phone className="h-4 w-4" /> Call {settings.contact_phone || BRAND.phone}
              </a>
              <Link to="/contact" className="btn-ghost-light !py-3 text-xs">
                <Mail className="h-4 w-4" /> Send an enquiry
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
