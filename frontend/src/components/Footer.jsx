import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { NAV_LINKS, BRAND } from '../data/site';
import { useDomains } from '../context/DomainContext';
import { getDomainSlug } from '../data/domains';
import Logo from './ui/Logo';
import {
  Phone, Mail, MapPin, MessageCircle, ArrowRight,
  ShieldCheck, CheckCircle2, Lock, Award, Clock3,
} from 'lucide-react';
const assurances = [
  { icon: ShieldCheck, title: 'Verified IEEE base papers', note: 'Authentic research references', color: 'text-blue-400 bg-blue-500/10' },
  { icon: CheckCircle2, title: 'Executable project code', note: 'Tested before delivery', color: 'text-emerald-400 bg-emerald-500/10' },
  { icon: Award, title: 'Guided viva preparation', note: 'Defence-ready documentation', color: 'text-accent-400 bg-accent-500/10' },
  { icon: Lock, title: 'Secure UPI verification', note: 'Transparent payment process', color: 'text-amber-400 bg-amber-500/10' },
];
const Footer = () => {
  const { settings } = useAuth();
  const { domains } = useDomains();
  return (
    <footer className="border-t border-brand-900 bg-brand-950 text-slate-300">
      <div className="container-page pt-14 pb-8">
        <div className="mb-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {assurances.map(({ icon: Icon, title, note, color }) => (
            <div key={title} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4">
              <span className={`rounded-lg p-2.5 ${color}`}><Icon className="h-5 w-5" /></span>
              <span>
                <span className="block text-xs font-bold text-white">{title}</span>
                <span className="block text-[11px] text-slate-400">{note}</span>
              </span>
            </div>
          ))}
        </div>
        <div className="grid gap-10 pb-12 md:grid-cols-2 lg:grid-cols-5 lg:gap-8">
          <div className="lg:col-span-2">
            <Logo height={50} plate />
            <p className="mt-5 max-w-md text-xs leading-6 text-slate-400">
              {BRAND.description} We combine academic rigour with practical engineering to help scholars publish, present and progress.
            </p>
            <div className="mt-6 space-y-2.5 text-xs">
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent-400" />
                <span>{settings.office_address || BRAND.address}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-accent-400" />
                <a href={`tel:${settings.contact_phone || BRAND.phone}`} className="font-semibold text-white hover:text-accent-400">
                  {settings.contact_phone || BRAND.phone}
                </a>
              </div>
              <div className="flex items-center gap-2.5">
                <MessageCircle className="h-4 w-4 shrink-0 text-emerald-400" />
                <a href={`https://wa.me/${settings.whatsapp_number || BRAND.whatsapp}`} target="_blank" rel="noreferrer" className="hover:text-emerald-300">
                  Chat on WhatsApp
                </a>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-amber-400" />
                <a href={`mailto:${settings.contact_email || BRAND.email}`} className="hover:text-white">
                  {settings.contact_email || BRAND.email}
                </a>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock3 className="h-4 w-4 shrink-0 text-slate-500" />
                <span>Monday – Saturday, 9:00 – 18:00 IST</span>
              </div>
            </div>
          </div>
          <div>
            <h3 className="mb-4 border-b border-white/10 pb-2 text-xs font-black uppercase tracking-widest text-white">Explore</h3>
            <ul className="space-y-2.5 text-xs">
              {NAV_LINKS.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="flex items-center gap-1.5 transition-colors hover:text-accent-400">
                    <ArrowRight className="h-3 w-3 text-slate-600" /> {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="mb-4 border-b border-white/10 pb-2 text-xs font-black uppercase tracking-widest text-white">Research domains</h3>
            <ul className="grid grid-cols-1 gap-2.5 text-xs">
              {domains.slice(0, 8).map((domain) => (
                <li key={domain.id}>
                  <Link to={`/projects?domain=${getDomainSlug(domain)}`} className="flex items-center gap-1.5 transition-colors hover:text-accent-400">
                    <ArrowRight className="h-3 w-3 shrink-0 text-slate-600" /> {domain.short}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="mb-4 border-b border-white/10 pb-2 text-xs font-black uppercase tracking-widest text-white">Our divisions</h3>
            <ul className="space-y-2.5 text-xs">
              <li><Link to="/services/s3-development" className="hover:text-accent-400">S3 Development</Link></li>
              <li><Link to="/services/s3-project-assistance" className="hover:text-accent-400">S3 Project Assistance</Link></li>
              <li><Link to="/academy" className="hover:text-accent-400">S3 Academy</Link></li>
              <li><Link to="/publications" className="hover:text-accent-400">Journal Publications</Link></li>
              <li><Link to="/projects" className="hover:text-accent-400">IEEE Project Repository</Link></li>
            </ul>
            <div className="mt-6 rounded-xl border border-accent-500/30 bg-accent-500/10 p-3 text-[11px]">
              <p className="font-bold text-accent-300">UPI / Google Pay</p>
              <p className="mt-1 font-mono text-white">{settings.upi_id || BRAND.upiId}</p>
              <p className="mt-1 text-slate-400">Payee: {settings.upi_payee_name || BRAND.name}</p>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-4 border-t border-white/10 pt-7 text-[11px] text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} <span className="font-bold text-slate-300">{BRAND.name}</span>. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/about" className="hover:text-slate-300">About</Link>
            <Link to="/publications" className="hover:text-slate-300">Publication ethics</Link>
            <Link to="/contact" className="hover:text-slate-300">Privacy</Link>
            <Link to="/contact" className="hover:text-slate-300">Terms</Link>
            <Link to="/admin/login" className="flex items-center gap-1 text-slate-500 transition-colors hover:text-accent-400">
              <ShieldCheck className="h-3.5 w-3.5" /> Admin access
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
export default Footer;