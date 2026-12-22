import React from 'react';
import { Link } from 'react-router-dom';
import { Code2, GraduationCap, FolderGit2, CheckCircle2, ArrowRight } from 'lucide-react';
const iconMap = { Code: Code2, GraduationCap, FolderGit2 };
const ServiceCard = ({ service }) => {
  if (!service) return null;
  const Icon = iconMap[service.icon] || Code2;
  const target = service.slug === 's3-academy' ? '/academy' : `/services/${service.slug}`;
  const features = Array.isArray(service.features)
    ? service.features
    : (() => { try { return JSON.parse(service.features || '[]'); } catch { return []; } })();
  return (
    <article className="surface surface-hover group flex h-full flex-col overflow-hidden">
      <div className="relative h-1.5 bg-gradient-to-r from-accent-400 via-accent-600 to-brand-800" />
      <div className="flex flex-1 flex-col p-6 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <span className="rounded-2xl bg-accent-50 p-3 text-accent-600 ring-1 ring-accent-100 transition-transform group-hover:scale-105">
            <Icon className="h-6 w-6" />
          </span>
          <span className="rounded-full bg-brand-50 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-brand-600">
            Core division
          </span>
        </div>
        <h3 className="mt-5 text-xl font-black text-brand-900">{service.title}</h3>
        {service.tagline && <p className="mt-1 text-xs font-bold text-accent-700">{service.tagline}</p>}
        <p className="mt-3 text-xs leading-6 text-slate-600">{service.short_description}</p>
        <ul className="mt-5 flex-1 space-y-2 border-t border-slate-100 pt-4">
          {features.slice(0, 4).map((feature, index) => (
            <li key={`${feature}-${index}`} className="flex items-start gap-2 text-xs text-slate-700">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-500" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
        <Link to={target} className="btn-primary mt-6 w-full !py-2.5 text-xs">
          Explore service <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    </article>
  );
};
export default ServiceCard;
