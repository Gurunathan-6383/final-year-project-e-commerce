import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHero from '../components/ui/PageHero';
import SectionHeading from '../components/ui/SectionHeading';
import ServiceCard from '../components/ServiceCard';
import { servicesAPI } from '../services/api';
import { FALLBACK_SERVICES, normalizeService } from '../data/services';
import {
  ClipboardList, Search, FileText, BadgeCheck, Send,
  ArrowRight, CheckCircle2, Clock3, ShieldCheck,
} from 'lucide-react';
const process = [
  { icon: ClipboardList, title: 'Share your requirement', text: 'Tell us your academic or business goal, timeline and any guidelines you must follow.' },
  { icon: Search, title: 'Expert assessment', text: 'A specialist reviews the scope and recommends a practical, ethical approach.' },
  { icon: FileText, title: 'Draft & review', text: 'You receive structured deliverables with source references and clear explanations.' },
  { icon: BadgeCheck, title: 'Delivery & support', text: 'Final review, documentation, walkthrough and follow-up guidance are included.' },
];
const Services = () => {
  const [services, setServices] = useState(FALLBACK_SERVICES);
  useEffect(() => {
    let mounted = true;
    servicesAPI.getAll().then((res) => {
      if (mounted && res.data?.success && res.data.services?.length) setServices(res.data.services.map(normalizeService));
    }).catch((error) => console.warn('Using cached service list:', error?.message));
    return () => { mounted = false; };
  },[]);
  return (
    <div className="font-sans">
      <PageHero
        eyebrow="Our services"
        title="Practical support for research, engineering and careers"
        description="Choose a division below. Each service is delivered by subject specialists with clear communication, documented outcomes and ethical practices."
      >
        <Link to="/contact" className="btn-primary text-xs">Request a consultation <ArrowRight className="h-4 w-4" /></Link>
      </PageHero>
      <section className="container-page py-16 sm:py-20">
        <SectionHeading
          eyebrow="Core divisions"
          title="Built around what scholars and teams actually need"
          description="From an initial topic discussion to a publication-ready manuscript or a deployed application, we stay with you throughout."
        />
        <div className="grid gap-6 md:grid-cols-3">
          {services.map((service) => <ServiceCard key={service.id} service={service} />)}
        </div>
      </section>
      <section className="border-y border-slate-200 bg-white py-16 sm:py-20">
        <div className="container-page">
          <SectionHeading eyebrow="How we work" title="A clear, four-step process" align="center" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {process.map(({ icon: Icon, title, text }, index) => (
              <div key={title} className="relative rounded-2xl border border-slate-200 bg-slate-50/60 p-5">
                <span className="absolute right-4 top-3 font-mono text-3xl font-black text-slate-200">0{index + 1}</span>
                <span className="rounded-xl bg-accent-50 p-2.5 text-accent-600"><Icon className="h-5 w-5" /></span>
                <h3 className="mt-4 text-sm font-black text-brand-900">{title}</h3>
                <p className="mt-2 text-xs leading-6 text-slate-600">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="container-page py-16 sm:py-20">
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="surface p-6 sm:p-8">
            <span className="eyebrow">Our promises</span>
            <h2 className="mt-4 text-2xl font-black text-brand-900">What you can expect from every engagement</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {[
                { icon: ShieldCheck, title: 'Originality checked', text: 'Every deliverable is screened and supported by traceable references.' },
                { icon: Clock3, title: 'Deadline aware', text: 'Timelines are agreed up front with milestone updates along the way.' },
                { icon: CheckCircle2, title: 'Explained clearly', text: 'You understand the method, not just the final file or document.' },
                { icon: Send, title: 'Follow-up support', text: 'Questions after delivery are answered by the same specialist team.' },
              ].map(({ icon: Icon, title, text }) => (
                <div key={title} className="flex items-start gap-3 rounded-xl bg-slate-50 p-4">
                  <Icon className="mt-0.5 h-5 w-5 shrink-0 text-accent-600" />
                  <div><h3 className="text-xs font-black text-brand-900">{title}</h3><p className="mt-1 text-[11px] leading-6 text-slate-600">{text}</p></div>
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-col justify-between rounded-3xl bg-brand-900 p-7 text-white">
            <div>
              <span className="eyebrow-light">Not sure where to start?</span>
              <h3 className="mt-4 text-2xl font-black">Tell us your goal, we'll map the route.</h3>
              <p className="mt-3 text-xs leading-6 text-slate-300">
                Share your requirement by form, email or WhatsApp. A specialist will respond with options and an honest scope assessment.
              </p>
            </div>
            <div className="mt-8 flex flex-col gap-3">
              <Link to="/contact" className="btn-primary text-xs">Send an enquiry</Link>
              <Link to="/projects" className="btn-ghost-light text-xs">Browse IEEE projects</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  ); 
};
export default Services;