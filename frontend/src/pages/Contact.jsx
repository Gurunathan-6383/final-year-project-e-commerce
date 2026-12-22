import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { enquiriesAPI } from '../services/api';
import { BRAND } from '../data/site';
import PageHero from '../components/ui/PageHero';
import {
  Phone, Mail, MapPin, MessageCircle, Clock,
  Send, CheckCircle, AlertCircle, Loader2, ShieldCheck,
} from 'lucide-react';

const Contact = () => {
  const { settings } = useAuth();
  const location = useLocation();
  const presetSubject = new URLSearchParams(location.search).get('subject') || '';

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: presetSubject,
    message: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const setField = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!form.name || !form.email || !form.phone || !form.message) {
      setErrorMsg('Please complete all required fields.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await enquiriesAPI.submitContact(form);
      if (res.data.success) {
        setSuccess(true);
        setForm({ name: '', email: '', phone: '', subject: '', message: '' });
      } else {
        setErrorMsg(res.data.message || 'Error sending message.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('The enquiry service is unavailable right now. Please call or message us directly.');
    } finally {
      setSubmitting(false);
    }
  };

  const phone = settings.contact_phone || BRAND.phone;
  const whatsapp = settings.whatsapp_number || BRAND.whatsapp;
  const email = settings.contact_email || BRAND.email;
  const address = settings.office_address || BRAND.address;
  const upiId = settings.upi_id || BRAND.upiId;

  const channels = [
    {
      icon: Phone,
      tone: 'bg-accent-50 text-accent-600',
      title: 'Telephone / Helpline',
      detail: 'Mon - Sat, 9:00 AM to 8:00 PM',
      value: phone,
      href: `tel:${phone}`,
    },
    {
      icon: MessageCircle,
      tone: 'bg-emerald-50 text-emerald-600',
      title: 'WhatsApp support',
      detail: 'Fastest response for project queries',
      value: `Chat on WhatsApp (+91 ${phone})`,
      href: `https://wa.me/${whatsapp}`,
    },
    {
      icon: Mail,
      tone: 'bg-sky-50 text-sky-600',
      title: 'Email address',
      detail: 'Official enquiries & project downloads',
      value: email,
      href: `mailto:${email}`,
    },
  ];

  return (
    <div className="bg-slate-50">
      <PageHero
        compact
        eyebrow="Contact us"
        title="Let’s shape your research or project idea"
        description="Talk to our technical advisors about IEEE project guidance, publication support, custom software, or student training."
      />

      <div className="container-page py-12 sm:py-16">
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="space-y-4">
            {channels.map(({ icon: Icon, tone, title, detail, value, href }) => (
              <a
                key={title}
                href={href}
                target={href.startsWith('http') ? '_blank' : undefined}
                rel={href.startsWith('http') ? 'noreferrer' : undefined}
                className="surface surface-hover flex items-start gap-3.5 p-5"
              >
                <span className={`rounded-xl p-3 ${tone}`}><Icon className="h-5 w-5" /></span>
                <span className="min-w-0">
                  <span className="block text-sm font-black text-brand-900">{title}</span>
                  <span className="mt-0.5 block text-xs text-slate-500">{detail}</span>
                  <span className="mt-1.5 block break-words text-xs font-bold text-accent-700">{value}</span>
                </span>
              </a>
            ))}

            <div className="surface flex items-start gap-3.5 p-5">
              <span className="rounded-xl bg-violet-50 p-3 text-violet-600"><MapPin className="h-5 w-5" /></span>
              <div>
                <h3 className="text-sm font-black text-brand-900">Office address</h3>
                <p className="mt-1 text-xs leading-6 text-slate-600">{address}</p>
              </div>
            </div>

            <div className="rounded-2xl bg-brand-950 p-5 text-xs text-slate-300 shadow-lg">
              <p className="flex items-center gap-1.5 font-bold text-accent-300">
                <ShieldCheck className="h-4 w-4" /> Official UPI merchant
              </p>
              <p className="mt-2">UPI number: <strong className="font-mono text-white">{phone}</strong></p>
              <p className="mt-1 text-slate-400">UPI ID: {upiId}</p>
            </div>
          </div>

          <div className="space-y-8 lg:col-span-2">
            <section className="surface p-6 sm:p-8">
              <div className="mb-6">
                <h2 className="text-xl font-black text-brand-900">Send us a message</h2>
                <p className="mt-1.5 text-sm text-slate-500">
                  Share your requirement and our team will respond within a few working hours.
                </p>
              </div>

              {success ? (
                <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
                  <CheckCircle className="mx-auto h-10 w-10 text-emerald-600" />
                  <h3 className="text-base font-black text-emerald-900">Thank you!</h3>
                  <p className="mx-auto max-w-md text-xs leading-6 text-emerald-700">
                    Your enquiry has been recorded. A support executive will contact you shortly.
                  </p>
                  <button onClick={() => setSuccess(false)} className="btn-outline mt-2">
                    Send another enquiry
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {errorMsg && (
                    <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="label" htmlFor="contact-name">Full name *</label>
                      <input id="contact-name" type="text" required value={form.name} onChange={setField('name')} placeholder="e.g. Arun Kumar" className="input" />
                    </div>
                    <div>
                      <label className="label" htmlFor="contact-email">Email address *</label>
                      <input id="contact-email" type="email" required value={form.email} onChange={setField('email')} placeholder="student@example.com" className="input" />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="label" htmlFor="contact-phone">Phone number *</label>
                      <input id="contact-phone" type="tel" required value={form.phone} onChange={setField('phone')} placeholder={BRAND.phone} className="input" />
                    </div>
                    <div>
                      <label className="label" htmlFor="contact-subject">Subject</label>
                      <input id="contact-subject" type="text" value={form.subject} onChange={setField('subject')} placeholder="e.g. IEEE Python project enquiry" className="input" />
                    </div>
                  </div>

                  <div>
                    <label className="label" htmlFor="contact-message">Message / requirements *</label>
                    <textarea id="contact-message" rows={5} required value={form.message} onChange={setField('message')} placeholder="Tell us about the domain, topic, or software support you need..." className="input resize-y" />
                  </div>

                  <button type="submit" disabled={submitting} className="btn-primary">
                    {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Send className="h-4 w-4" /> Submit enquiry</>}
                  </button>
                </form>
              )}
            </section>

            <section className="surface overflow-hidden p-2">
              <iframe
                src={settings.google_map_embed || `https://www.google.com/maps?q=${encodeURIComponent('Simmakkal, Madurai, Tamil Nadu')}&output=embed`}
                title="S3-PRZ office location map"
                width="100%"
                height="300"
                className="rounded-xl"
                style={{ border: 0 }}
                allowFullScreen=""
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
              <p className="flex items-center gap-1.5 px-3 py-2 text-[11px] text-slate-500">
                <Clock className="h-3 w-3" /> Visits by appointment, Monday to Saturday.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Contact;
