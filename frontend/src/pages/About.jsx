import React from 'react';
import { Link } from 'react-router-dom';
import PageHero from '../components/ui/PageHero';
import SectionHeading from '../components/ui/SectionHeading';
import Logo from '../components/ui/Logo';
import teamImage from '../assets/brand/s3prz-team.jpg';
import { BRAND } from '../data/site';
import {
  Target, Eye, ShieldCheck, Handshake, Clock3,
  BookOpen, Code2, GraduationCap, ArrowRight, CheckCircle2,
} from 'lucide-react';

const values = [
  { icon: ShieldCheck, title: 'Integrity first', text: 'Original work, honest guidance and transparent processes in every engagement.' },
  { icon: BookOpen, title: 'Academic rigour', text: 'Research is traced back to verifiable sources and presented with proper citations.' },
  { icon: Handshake, title: 'Scholar partnership', text: 'We work alongside students and researchers from topic selection to final defence.' },
  { icon: Clock3, title: 'Reliable delivery', text: 'Clear timelines, regular updates and support when deadlines matter most.' },
];

const divisions = [
  { icon: Code2, title: 'S3 Development', text: 'Production web, mobile and cloud engineering for institutions and enterprises.', to: '/services/s3-development' },
  { icon: GraduationCap, title: 'S3 Academy', text: 'Industry-aligned training programmes with hands-on project experience.', to: '/academy' },
  { icon: BookOpen, title: 'Research & Publications', text: 'Manuscript, thesis and journal publication guidance with ethical review.', to: '/publications' },
];

const About = () => (
  <div className="font-sans">
    <PageHero
      eyebrow="About S3-PRZ"
      title="Research-led guidance, built on fifteen years of practice"
      description="S3-PRZ Research & Publications is a multidisciplinary academic and technology practice supporting scholars, engineers and institutions across India."
    >
      <div className="flex flex-wrap gap-3">
        <Link to="/services" className="btn-primary text-xs">Explore our services <ArrowRight className="h-4 w-4" /></Link>
        <Link to="/contact" className="btn-ghost-light text-xs">Talk to an advisor</Link>
      </div>
    </PageHero>

    <section className="container-page grid items-center gap-12 py-16 sm:py-20 lg:grid-cols-2">
      <div>
        <Logo height={58} />
        <span className="eyebrow mt-6">Our mission</span>
        <h2 className="mt-4 text-3xl font-black tracking-tight text-brand-900 sm:text-4xl">
          Making research accessible, understandable and publishable
        </h2>
        <p className="mt-5 text-sm leading-7 text-slate-600">
          Our mission is to empower researchers and scholars by simplifying academic challenges and delivering innovative, reliable and result-oriented research and technology solutions. We combine subject expertise with practical engineering so that every deliverable is both academically defensible and technically sound.
        </p>
        <div className="mt-7 space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <Target className="mt-0.5 h-5 w-5 shrink-0 text-accent-600" />
            <div><h3 className="text-sm font-bold text-brand-900">Our focus</h3><p className="mt-1 text-xs leading-6 text-slate-600">Original research support, verified project implementation and clear scholarly communication.</p></div>
          </div>
          <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <Eye className="mt-0.5 h-5 w-5 shrink-0 text-accent-600" />
            <div><h3 className="text-sm font-bold text-brand-900">Our vision</h3><p className="mt-1 text-xs leading-6 text-slate-600">To be a trusted partner for scholars turning ideas into published, practice-ready outcomes.</p></div>
          </div>
        </div>
      </div>
      <div className="relative">
        <div className="absolute -inset-4 rounded-3xl bg-accent-500/10 blur-2xl" />
        <img src={teamImage} alt="S3-PRZ research team" className="relative aspect-[4/3] w-full rounded-3xl border border-slate-200 object-cover shadow-xl" loading="lazy" />
      </div>
    </section>

    <section className="border-y border-slate-200 bg-white py-16 sm:py-20">
      <div className="container-page">
        <SectionHeading eyebrow="What defines us" title="Values behind every deliverable" align="center" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {values.map(({ icon: Icon, title, text }) => (
            <div key={title} className="surface p-5">
              <Icon className="h-5 w-5 text-accent-600" />
              <h3 className="mt-4 text-sm font-black text-brand-900">{title}</h3>
              <p className="mt-2 text-xs leading-6 text-slate-600">{text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>

    <section className="container-page py-16 sm:py-20">
      <SectionHeading
        eyebrow="Our divisions"
        title="One team, multiple areas of expertise"
        description="Each division is staffed by specialists, but every scholar works with a single coordinated point of contact."
      />
      <div className="grid gap-5 md:grid-cols-3">
        {divisions.map(({ icon: Icon, title, text, to }) => (
          <Link key={title} to={to} className="surface surface-hover group p-6">
            <span className="rounded-xl bg-accent-50 p-3 text-accent-600"><Icon className="h-6 w-6" /></span>
            <h3 className="mt-4 text-base font-black text-brand-900">{title}</h3>
            <p className="mt-2 text-xs leading-6 text-slate-600">{text}</p>
            <p className="mt-5 text-xs font-bold text-accent-700">Learn more <ArrowRight className="inline h-3.5 w-3.5 transition-transform group-hover:translate-x-1" /></p>
          </Link>
        ))}
      </div>
      <div className="mt-10 rounded-2xl bg-brand-900 p-6 text-white sm:p-8">
        <h3 className="text-lg font-black">Working hours & contact</h3>
        <p className="mt-2 text-xs leading-6 text-slate-300">
          Monday – Saturday, 9:00 – 18:00 IST · {BRAND.address}
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <a href={`mailto:${BRAND.email}`} className="btn-primary text-xs">Email {BRAND.email}</a>
          <Link to="/contact" className="btn-ghost-light text-xs">Contact form</Link>
        </div>
      </div>
    </section>

    <section className="container-page pb-16 sm:pb-20">
      <div className="surface p-6 sm:p-8">
        <h2 className="text-xl font-black text-brand-900">A few commitments we never compromise on</h2>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {['Work is prepared from the scholar’s own material and cited correctly', 'Similarity and originality checks are completed before delivery', 'Methods and limitations are explained plainly', 'No fabricated results or invented implementation claims'].map((item) => (
            <p key={item} className="flex items-start gap-2 text-xs leading-6 text-slate-600">
              <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-600" /> {item}
            </p>
          ))}
        </div>
      </div>
    </section>
  </div>
);

export default About;
