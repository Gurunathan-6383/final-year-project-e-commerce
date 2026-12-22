import React from 'react';
import { Sparkles } from 'lucide-react';
const PageHero = ({ eyebrow, title, description, children, compact = false }) => (
  <section className="relative overflow-hidden bg-brand-950 text-white">
    <div className="pointer-events-none absolute -left-24 -top-32 h-80 w-80 rounded-full bg-accent-500/15 blur-3xl" />
    <div className="pointer-events-none absolute -bottom-40 right-0 h-96 w-96 rounded-full bg-accent-400/10 blur-3xl" />
    <div className="pointer-events-none absolute inset-0 opacity-[0.06] [background-image:linear-gradient(to_right,white_1px,transparent_1px),linear-gradient(to_bottom,white_1px,transparent_1px)] [background-size:48px_48px]" />
    <div className={`container-page relative z-10 ${compact ? 'py-12 sm:py-16' : 'py-16 sm:py-20 lg:py-24'}`}>
      <div className="max-w-4xl">
        {eyebrow && (
          <span className="eyebrow-light">
            <Sparkles className="h-3.5 w-3.5" />
            {eyebrow}
          </span>
        )}
        <h1 className="mt-5 text-3xl font-black leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
          {title}
        </h1>
        {description && (
          <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-300 sm:text-base">
            {description}
          </p>
        )}
        {children && <div className="mt-7">{children}</div>}
      </div>
    </div>
  </section>
);
export default PageHero;
