import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { adminAPI } from '../../services/api';
import { AnnouncementBarView } from '../AnnouncementBar';
import {
  ANNOUNCEMENT_LIMITS,
  normalizeHex,
  toAnnouncementForm,
  toAnnouncementPayload,
  validateAnnouncementSettings,
} from '../../utils/announcement';
import {
  AlertCircle, ArrowLeftRight, Check, Eye, Gauge, Loader2, Megaphone,
  Palette, Power, RotateCcw, Save, Sparkles, Type,
} from 'lucide-react';
const PRESETS = [
  { name: 'Dark Navy + White', background: '#0f172a', textColor: '#f8fafc' },
  { name: 'Black + Yellow', background: '#000000', textColor: '#facc15' },
  { name: 'Orange + White', background: '#ea580c', textColor: '#ffffff' },
  { name: 'Green + White', background: '#15803d', textColor: '#ffffff' },
  { name: 'Purple + White', background: '#6b21a8', textColor: '#ffffff' },
];
const DIRECTIONS = [
  { id: 'ltr', label: 'Left to right', hint: 'Text enters from the left and moves right.' },
  { id: 'rtl', label: 'Right to left', hint: 'Text enters from the right and moves left.' },
];
const ColorField = ({ id, label, hint, value, onChange, error }) => (
  <div>
    <label className="label" htmlFor={id}>{label}</label>
    <div className="flex gap-2">
      <input
        type="color"
        value={normalizeHex(value, '#000000')}
        onChange={(event) => onChange(event.target.value)}
        aria-label={`${label} picker`}
        className="h-10 w-14 shrink-0 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
      />
      <input
        id={id}
        className={`input font-mono uppercase ${error ? 'border-rose-400' : ''}`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="#0f172a"
        maxLength={7}
      />
    </div>
    {hint && <p className="mt-1 text-[10px] text-slate-400">{hint}</p>}
    {error && <p className="mt-1 text-[10px] font-semibold text-rose-600">{error}</p>}
  </div>
);
  const AnnouncementManager = ({ notify }) => {
  const { refreshSettings } = useAuth();
  const previewRef = useRef(null);
  const [form, setForm] = useState(() => toAnnouncementForm());
  const [savedForm, setSavedForm] = useState(() => toAnnouncementForm());
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await adminAPI.getAnnouncementSettings();
      if (response.data?.success) {
        const next = toAnnouncementForm(response.data.settings);
        setForm(next);
        setSavedForm(next);
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load announcement settings.');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);
  const errors = useMemo(
    () => ({ ...validateAnnouncementSettings(form), ...fieldErrors }),
    [form, fieldErrors]
  );
  const isDirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(savedForm),
    [form, savedForm]
  );
  const updateField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    setFieldErrors((previous) => {
      if (!previous[field]) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
  };
  const applyPreset = (preset) => {
    setForm((previous) => ({
      ...previous,
      announcement_background: preset.background,
      announcement_text_color: preset.textColor,
    }));
    setFieldErrors((previous) => {
      const next = { ...previous };
      delete next.announcement_background;
      delete next.announcement_text_color;
      return next;
    });
  };
  const handleSave = async () => {
    if (Object.keys(errors).length > 0) {
      setError('Please fix the highlighted fields before saving.');
      return;
    }
    setSaving(true);
    setError('');
    setFieldErrors({});
    try {
      const response = await adminAPI.updateAnnouncementSettings(toAnnouncementPayload(form));
      const next = toAnnouncementForm(response.data.settings);
      setForm(next);
      setSavedForm(next);
      await refreshSettings();
      notify(response.data.message || 'Announcement bar settings saved.');
    } catch (requestError) {
      const message = requestError.response?.data?.message || 'Unable to save announcement settings.';
      const field = requestError.response?.data?.field;
      setError(message);
      if (field) setFieldErrors({ [field]: message });
      notify(message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleReset = async () => {
    setResetting(true);
    setError('');
    setFieldErrors({});
    try {
      const response = await adminAPI.resetAnnouncementSettings();
      const next = toAnnouncementForm(response.data.settings);
      setForm(next);
      setSavedForm(next);
      await refreshSettings();
      notify(response.data.message || 'Announcement bar restored to defaults.');
    } catch (requestError) {
      const message = requestError.response?.data?.message || 'Unable to reset announcement settings.';
      setError(message);
      notify(message, 'error');
    } finally {
      setResetting(false);
    }
  };
  const handlePreview = () => {
    previewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  if (loading) {
    return (
      <div className="surface flex items-center justify-center gap-2 p-12 text-xs font-bold text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading announcement settings...
      </div>
    );
  }
  const fontSizeValue = Number(form.announcement_font_size) || 12;
  const speedValue = Number(form.announcement_speed) || 35;
  return (
    <div className="space-y-5">
      <section className="surface flex flex-col gap-4 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <span className="rounded-xl bg-accent-50 p-2.5 text-accent-700"><Megaphone className="h-5 w-5" /></span>
          <div>
            <h2 className="text-sm font-black text-brand-900">Announcement bar</h2>
            <p className="mt-1 max-w-xl text-[11px] leading-5 text-slate-500">
              Control the scrolling message at the top of the public website. Updates are saved in the database and appear after a page refresh — no rebuild needed.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handlePreview} className="btn-outline !px-4 !py-2 text-xs">
            <Eye className="h-4 w-4" /> Preview
          </button>
          <button
            type="button"
            onClick={handleReset}
            disabled={resetting}
            className="btn-outline !px-4 !py-2 text-xs disabled:opacity-50"
          >
            {resetting ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
            Reset to Default
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !isDirty}
            className="btn-primary !px-4 !py-2 text-xs disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Changes
          </button>
        </div>
      </section>
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-[11px] font-semibold text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </div>
      )}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        {/* Settings form */}
        <section className="surface space-y-6 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-start gap-3">
              <span className="rounded-lg bg-white p-2 text-brand-700 shadow-sm"><Power className="h-4 w-4" /></span>
              <div>
                <p className="text-xs font-black text-brand-900">Announcement status</p>
                <p className="mt-1 text-[11px] text-slate-500">Disabled bars are removed completely from the public website.</p>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <button
                type="button"
                role="switch"
                aria-checked={form.announcement_enabled}
                aria-label="Toggle announcement bar"
                onClick={() => updateField('announcement_enabled', !form.announcement_enabled)}
                className={`relative h-6 w-11 rounded-full transition-colors ${form.announcement_enabled ? 'bg-emerald-500' : 'bg-slate-300'}`}
              >
                <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${form.announcement_enabled ? 'left-[22px]' : 'left-0.5'}`} />
              </button>
              <span className={`text-[10px] font-black uppercase ${form.announcement_enabled ? 'text-emerald-600' : 'text-slate-500'}`}>
                {form.announcement_enabled ? 'Enabled' : 'Disabled'}
              </span>
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between gap-3">
              <label className="label flex items-center gap-2" htmlFor="announcement_text">
                <Type className="h-3.5 w-3.5 text-accent-600" /> Announcement text
              </label>
              <span className="text-[10px] font-semibold text-slate-400">
                {form.announcement_text.length}/{ANNOUNCEMENT_LIMITS.text}
              </span>
            </div>
            <textarea
              id="announcement_text"
              rows={4}
              maxLength={ANNOUNCEMENT_LIMITS.text}
              value={form.announcement_text}
              onChange={(event) => updateField('announcement_text', event.target.value)}
              placeholder="🚀 IEEE Projects 2026–2027 • Final Year Projects • Research & Publications"
              className={`input resize-y ${errors.announcement_text ? 'border-rose-400' : ''}`}
            />
            {errors.announcement_text && <p className="mt-1 text-[10px] font-semibold text-rose-600">{errors.announcement_text}</p>}
            <p className="mt-1 text-[10px] text-slate-400">Emojis, symbols and long messages are supported.</p>
          </div>
          <div>
            <p className="label flex items-center gap-2"><Sparkles className="h-3.5 w-3.5 text-accent-600" /> Colour presets</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {PRESETS.map((preset) => {
                const active = form.announcement_background === preset.background
                  && form.announcement_text_color === preset.textColor;
                return (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={`rounded-xl border p-2 text-left transition-all ${
                      active
                        ? 'border-accent-500 bg-accent-50 ring-2 ring-accent-500/20'
                        : 'border-slate-200 hover:border-accent-300 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className="flex h-8 items-center justify-center rounded-lg text-[11px] font-black"
                      style={{ backgroundColor: preset.background, color: preset.textColor }}
                    >
                      Aa
                    </span>
                    <span className="mt-1.5 block truncate text-[10px] font-bold text-brand-900">{preset.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <ColorField
              id="announcement_background"
              label="Background colour"
              hint="Pick a colour or type a HEX value."
              value={form.announcement_background}
              onChange={(value) => updateField('announcement_background', value)}
              error={errors.announcement_background}
            />
            <ColorField
              id="announcement_text_color"
              label="Text colour"
              hint="Choose a colour with strong contrast."
              value={form.announcement_text_color}
              onChange={(value) => updateField('announcement_text_color', value)}
              error={errors.announcement_text_color}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between gap-3">
                <label className="label flex items-center gap-2" htmlFor="announcement_font_size">
                  <Type className="h-3.5 w-3.5 text-accent-600" /> Font size
                </label>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-black text-brand-800">
                  {form.announcement_font_size || '—'} px
                </span>
              </div>
              <input
                type="range"
                min={ANNOUNCEMENT_LIMITS.fontSize.min}
                max={ANNOUNCEMENT_LIMITS.fontSize.max}
                step="1"
                value={Math.min(ANNOUNCEMENT_LIMITS.fontSize.max, Math.max(ANNOUNCEMENT_LIMITS.fontSize.min, fontSizeValue))}
                onChange={(event) => updateField('announcement_font_size', event.target.value)}
                className="mt-2 w-full accent-accent-500"
                aria-label="Announcement font size slider"
              />
              <input
                id="announcement_font_size"
                type="number"
                min={ANNOUNCEMENT_LIMITS.fontSize.min}
                max={ANNOUNCEMENT_LIMITS.fontSize.max}
                value={form.announcement_font_size}
                onChange={(event) => updateField('announcement_font_size', event.target.value)}
                className={`input mt-2 ${errors.announcement_font_size ? 'border-rose-400' : ''}`}
              />
              {errors.announcement_font_size && <p className="mt-1 text-[10px] font-semibold text-rose-600">{errors.announcement_font_size}</p>}
            </div>
            <div>
              <div className="flex items-center justify-between gap-3">
                <label className="label flex items-center gap-2" htmlFor="announcement_speed">
                  <Gauge className="h-3.5 w-3.5 text-accent-600" /> Scrolling speed
                </label>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-black text-brand-800">
                  {form.announcement_speed || '—'} s
                </span>
              </div>
              <input
                type="range"
                min={ANNOUNCEMENT_LIMITS.speed.min}
                max={ANNOUNCEMENT_LIMITS.speed.max}
                step="1"
                value={Math.min(ANNOUNCEMENT_LIMITS.speed.max, Math.max(ANNOUNCEMENT_LIMITS.speed.min, speedValue))}
                onChange={(event) => updateField('announcement_speed', event.target.value)}
                className="mt-2 w-full accent-accent-500"
                aria-label="Announcement scrolling speed slider"
              />
              <input
                id="announcement_speed"
                type="number"
                min={ANNOUNCEMENT_LIMITS.speed.min}
                max={ANNOUNCEMENT_LIMITS.speed.max}
                value={form.announcement_speed}
                onChange={(event) => updateField('announcement_speed', event.target.value)}
                className={`input mt-2 ${errors.announcement_speed ? 'border-rose-400' : ''}`}
              />
              {errors.announcement_speed && <p className="mt-1 text-[10px] font-semibold text-rose-600">{errors.announcement_speed}</p>}
              <p className="mt-1 text-[10px] text-slate-400">Seconds per full loop — lower values scroll faster.</p>
            </div>
          </div>
          <div>
            <p className="label flex items-center gap-2"><ArrowLeftRight className="h-3.5 w-3.5 text-accent-600" /> Text direction</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {DIRECTIONS.map((direction) => {
                const active = form.announcement_direction === direction.id;
                return (
                  <button
                    key={direction.id}
                    type="button"
                    onClick={() => updateField('announcement_direction', direction.id)}
                    className={`rounded-xl border p-3 text-left transition-all ${
                      active
                        ? 'border-accent-500 bg-accent-50 ring-2 ring-accent-500/20'
                        : 'border-slate-200 hover:border-accent-300 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2 text-xs font-black text-brand-900">
                      {active ? <Check className="h-3.5 w-3.5 text-accent-600" /> : <ArrowLeftRight className="h-3.5 w-3.5 text-slate-400" />}
                      {direction.label}
                    </span>
                    <span className="mt-1 block text-[10px] text-slate-500">{direction.hint}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
        {/* Live preview */}
        <section className="space-y-4 xl:sticky xl:top-6 xl:self-start">
          <div className="surface p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-black text-brand-900">Live preview</h3>
                <p className="mt-1 text-[10px] text-slate-500">Updates instantly as you type or adjust colours.</p>
              </div>
              <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold ${
                isDirty ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'
              }`}>
                {isDirty ? 'Unsaved draft' : 'Saved'}
              </span>
            </div>
            <div ref={previewRef} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <AnnouncementBarView settings={form} preview />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 text-[10px]">
              <div className="rounded-lg bg-slate-50 p-2.5">
                <p className="font-bold uppercase tracking-wide text-slate-400">Status</p>
                <p className="mt-0.5 font-black text-brand-900">{form.announcement_enabled ? 'Visible' : 'Hidden'}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5">
                <p className="font-bold uppercase tracking-wide text-slate-400">Speed</p>
                <p className="mt-0.5 font-black text-brand-900">{form.announcement_speed}s / loop</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5">
                <p className="font-bold uppercase tracking-wide text-slate-400">Font size</p>
                <p className="mt-0.5 font-black text-brand-900">{form.announcement_font_size}px</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5">
                <p className="font-bold uppercase tracking-wide text-slate-400">Direction</p>
                <p className="mt-0.5 font-black uppercase text-brand-900">{form.announcement_direction}</p>
              </div>
            </div>
          </div>
          <div className="flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50 p-3 text-[11px] font-semibold leading-5 text-sky-900">
            <Palette className="mt-0.5 h-4 w-4 shrink-0" />
            The public bar reads these values from the same database settings endpoint used by the rest of the website. Saving here is enough to update it everywhere.
          </div>
        </section>
      </div>
    </div>
  );
};
export default AnnouncementManager;
