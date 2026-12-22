import React from 'react';
import {
  Brain, Cpu, Wifi, Globe, Smartphone, Cloud, ShieldCheck,
  BarChart3, Microchip, Zap, Network, Layers,
} from 'lucide-react';
import { useDomains } from '../../context/DomainContext';
import { getDomainIconName, getDomainSlug, getPrimaryDomain } from '../../data/domains';
const ICONS = {
  Brain, Cpu, Wifi, Globe, Smartphone, Cloud, ShieldCheck,
  BarChart3, Microchip, Zap, Network, Layers,
};
const STYLES = {
  'ai-machine-learning': 'from-[#fff1e6] to-[#ffe0c7] text-accent-700',
  'deep-learning': 'from-[#fff4e8] to-[#ffdfc4] text-accent-700',
  'iot-projects': 'from-[#eef8f4] to-[#d8efe6] text-emerald-700',
  'web-development': 'from-[#eef3fb] to-[#dbe7fa] text-blue-700',
  'android-projects': 'from-[#f1f0fb] to-[#e2dff8] text-indigo-700',
  'cloud-computing': 'from-[#eef7fd] to-[#d9ecfa] text-sky-700',
  'cyber-security': 'from-[#fff1ed] to-[#ffded3] text-rose-700',
  'data-science': 'from-[#fff7e8] to-[#ffedcb] text-amber-700',
  'vlsi-embedded': 'from-[#f0f4f7] to-[#dde6ee] text-brand-700',
  'matlab-power': 'from-[#fff4e5] to-[#ffe5c2] text-orange-700',
  networking: 'from-[#eef6fb] to-[#dcecf6] text-cyan-700',
};
const DEFAULT_STYLE = 'from-[#f4f5f7] to-[#e6e9ee] text-brand-600';
const ProjectThumb = ({ project, className = '' }) => {
  const { domains } = useDomains();
  const domain = getPrimaryDomain(project, domains);
  const Icon = ICONS[getDomainIconName(domain)] || Layers;
  const style = STYLES[getDomainSlug(domain)] || DEFAULT_STYLE;
  if (project?.image_url) {
    return (
      <div className={`relative aspect-[16/9] w-full overflow-hidden bg-slate-100 ${className}`}>
        <img
          src={project.image_url}
          alt={`${project.title} preview`}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
      </div>
    );
  }
  return (
    <div className={`relative aspect-[16/9] w-full overflow-hidden bg-gradient-to-br ${style} ${className}`}>
      <div className="absolute inset-0 opacity-25 [background-image:radial-gradient(currentColor_1px,transparent_1px)] [background-size:16px_16px]" />
      <div className="absolute -right-6 -top-8 h-32 w-32 rounded-full border-[14px] border-current opacity-10" />
      <div className="absolute bottom-5 left-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/80 shadow-sm backdrop-blur-sm">
        <Icon className="h-7 w-7" strokeWidth={1.8} />
      </div>
      <div className="absolute bottom-6 right-5 text-right">
        <p className="font-mono text-[11px] font-black tracking-widest opacity-70">
          {project?.project_code || 'PROJECT'}
        </p>
        <p className="max-w-[11rem] text-[10px] font-semibold uppercase tracking-wider opacity-60">
          {domain?.short}
        </p>
      </div>
    </div>
  );
};
export default ProjectThumb;
