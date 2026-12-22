import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Sparkles } from 'lucide-react';
import Logo from './Logo';
const AuthShell = ({ title, description, children, footer, dark = false, wide = false, eyebrow = 'Student & research portal' }) => (
  <div className={`relative flex min-h-[85vh] items-center justify-center overflow-hidden px-4 py-12 ${dark ? 'bg-brand-950' : 'bg-slate-50'}`}>
    <div className="pointer-events-none absolute -left-32 -top-40 h-96 w-96 rounded-full bg-accent-500/15 blur-3xl" />
    <div className="pointer-events-none absolute -bottom-40 -right-24 h-96 w-96 rounded-full bg-accent-400/10 blur-3xl" />
    <div className="pointer-events-none absolute inset-0 opacity-[0.04] [background-image:linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] [background-size:48px_48px]" />
    <div className={`relative w-full ${wide ? 'max-w-2xl' : 'max-w-md'}`}>
      <Link
        to="/"
        className={`mb-6 inline-flex items-center gap-1.5 text-xs font-bold transition-colors ${dark ? 'text-slate-300 hover:text-white' : 'text-slate-500 hover:text-accent-600'}`}
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to S3-PRZ
      </Link>
      <div className={`rounded-3xl border p-6 shadow-2xl backdrop-blur-sm sm:p-8 ${dark ? 'border-white/10 bg-brand-900/80' : 'border-slate-200/80 bg-white/95'}`}>
        <div className="mb-7 flex flex-col items-center text-center">
          <div className={`mb-5 inline-flex rounded-xl px-3 py-2 ${dark ? 'bg-white' : 'bg-slate-50 ring-1 ring-slate-200'}`}>
            <Logo height={42} />
          </div>
          <span className={dark ? 'eyebrow-light' : 'eyebrow'}>
            <Sparkles className="h-3.5 w-3.5" /> {eyebrow}
          </span>
          <h1 className={`mt-4 text-2xl font-black tracking-tight sm:text-3xl ${dark ? 'text-white' : 'text-brand-900'}`}>
            {title}
          </h1>
          {description && (
            <p className={`mt-2 max-w-sm text-xs leading-6 sm:text-sm ${dark ? 'text-slate-300' : 'text-slate-500'}`}>
              {description}
            </p>
          )}
        </div>
        {children}
        {footer && (
          <div className={`mt-7 border-t pt-5 text-center text-xs ${dark ? 'border-white/10 text-slate-400' : 'border-slate-100 text-slate-500'}`}>
            {footer}
          </div>
        )}
      </div>
    </div>
  </div>
);
export default AuthShell;
