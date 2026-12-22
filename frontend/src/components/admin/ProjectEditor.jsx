import React, { useEffect, useMemo, useRef, useState } from 'react';
import { adminAPI } from '../../services/api';
import ProjectThumb from '../ui/ProjectThumb';
import {
  X, Save, UploadCloud, Image as ImageIcon, Video, FileText,
  Trash2, Eye, LayoutGrid, AlertCircle, Loader2,
  Sparkles,
} from 'lucide-react';

const EMPTY_FORM = {
  project_code: '',
  title: '',
  category_id: '',
  technology: '',
  ieee_year: String(new Date().getFullYear()),
  price: '1999',
  original_price: '3499',
  short_description: '',
  abstract: '',
  introduction: '',
  problem_statement: '',
  existing_system: '',
  proposed_system: '',
  modules: '',
  key_features: '',
  software_requirements: '',
  hardware_requirements: '',
  demo_video_url: '',
  base_paper_url: '',
  image_url: '',
  is_featured: false,
  is_active: true,
};

const listToText = (value) => {
  if (Array.isArray(value)) return value.join('\n');
  if (!value) return '';
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.join('\n') : value;
    } catch {
      return value;
    }
  }
  return String(value);
};

const textToList = (value = '') =>
  String(value).split(/\r?\n|;/).map((item) => item.trim()).filter(Boolean);

const makeCode = (title = '') => {
  const initials = title
    .split(/\s+/)
    .filter((word) => /^[a-zA-Z]/.test(word))
    .slice(0, 3)
    .map((word) => word[0].toUpperCase())
    .join('');
  return `${initials || 'PRJ'}${String(Date.now()).slice(-5)}`;
};

const slugify = (title = '', code = '') =>
  `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '')}-${code.toLowerCase()}`;

const formatBytes = (bytes = 0) => {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const EditorSection = ({ icon: Icon, title, description, children }) => (
  <section className="space-y-4">
    <div className="flex items-start gap-3 border-b border-slate-100 pb-3">
      <span className="rounded-xl bg-accent-50 p-2 text-accent-700">
        <Icon className="h-4 w-4" />
      </span>
      <div>
        <h3 className="text-sm font-black text-brand-900">{title}</h3>
        {description && <p className="mt-0.5 text-[11px] leading-5 text-slate-500">{description}</p>}
      </div>
    </div>
    {children}
  </section>
);

const ToggleField = ({ label, description, checked, onChange, icon: Icon }) => (
  <button
    type="button"
    onClick={() => onChange(!checked)}
    className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
      checked ? 'border-accent-300 bg-accent-50' : 'border-slate-200 bg-white hover:border-slate-300'
    }`}
  >
    <span className={`rounded-lg p-2 ${checked ? 'bg-accent-500 text-white' : 'bg-slate-100 text-slate-500'}`}>
      <Icon className="h-4 w-4" />
    </span>
    <span className="flex-1">
      <span className="block text-xs font-bold text-brand-900">{label}</span>
      <span className="mt-0.5 block text-[10px] leading-4 text-slate-500">{description}</span>
    </span>
    <span className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${checked ? 'bg-accent-500' : 'bg-slate-300'}`}>
      <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${checked ? 'left-[16px]' : 'left-0.5'}`} />
    </span>
  </button>
);

const PreviewPanel = ({ form, category, cardPreview, previewTab, setPreviewTab, hasVideo = false }) => {
  const previewProject = useMemo(() => ({
    ...form,
    image_url: cardPreview,
    category_name: category?.name || 'Uncategorised',
    category_slug: category?.slug || '',
    modules: textToList(form.modules),
    key_features: textToList(form.key_features),
  }), [form, category, cardPreview]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-accent-700">Live preview</p>
          <p className="mt-0.5 text-[10px] text-slate-500">Updates as you type</p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Live
        </span>
      </div>

      <div className="inline-flex rounded-xl bg-slate-200/70 p-1">
        {[
          { id: 'card', label: 'Project card' },
          { id: 'details', label: 'Detail view' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setPreviewTab(tab.id)}
            className={`flex-1 rounded-lg px-3 py-1.5 text-[10px] font-bold transition-colors ${
              previewTab === tab.id ? 'bg-white text-brand-900 shadow-sm' : 'text-slate-500 hover:text-brand-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {previewTab === 'card' ? (
        <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="relative">
            <ProjectThumb project={previewProject} />
            <span className="absolute left-2 top-2 rounded-md bg-brand-900/90 px-2 py-1 font-mono text-[9px] font-black text-white">
              {form.project_code || 'NEW-CODE'}
            </span>
            {form.is_featured && (
              <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-md bg-accent-500 px-2 py-1 text-[9px] font-black text-white">
                <Sparkles className="h-2.5 w-2.5" /> Featured
              </span>
            )}
          </div>
          <div className="p-3">
            <p className="text-[9px] font-bold uppercase tracking-wider text-accent-700">
              {category?.name || 'Select a category'}
            </p>
            <h4 className="mt-1 text-xs font-black leading-snug text-brand-900">
              {form.title || 'Project title appears here'}
            </h4>
            <p className="mt-1 line-clamp-2 text-[10px] leading-5 text-slate-500">
              {form.short_description || 'The short description appears here.'}
            </p>
            <div className="mt-3 flex items-end justify-between border-t border-slate-100 pt-2">
              <span className="text-sm font-black text-brand-900">
                ₹{Number(form.price || 0).toLocaleString('en-IN')}
              </span>
              <span className="text-[9px] font-bold text-accent-700">Buy Now</span>
            </div>
          </div>
        </article>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="bg-brand-950 p-4 text-white">
            <div className="flex flex-wrap gap-1.5">
              <span className="rounded bg-accent-500 px-2 py-0.5 font-mono text-[9px] font-black">
                {form.project_code || 'NEW-CODE'}
              </span>
              <span className="rounded bg-white/10 px-2 py-0.5 text-[9px]">IEEE {form.ieee_year}</span>
              {!form.is_active && (
                <span className="rounded bg-rose-500/20 px-2 py-0.5 text-[9px] text-rose-300">Hidden</span>
              )}
            </div>
            <h4 className="mt-2 text-sm font-black leading-snug">
              {form.title || 'Project title appears here'}
            </h4>
            <p className="mt-2 line-clamp-3 text-[10px] leading-5 text-slate-300">
              {form.short_description || 'The public description appears here.'}
            </p>
          </div>
          <div className="space-y-3 p-4">
            <div>
              <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">Technology</p>
              <p className="mt-1 text-[10px] leading-5 text-slate-700">{form.technology || 'Not set'}</p>
            </div>
            <div>
              <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">Abstract</p>
              <p className="mt-1 line-clamp-4 text-[10px] leading-5 text-slate-600">
                {form.abstract || 'The abstract appears here.'}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-slate-50 p-2">
                <p className="text-[9px] text-slate-400">Modules</p>
                <p className="text-sm font-black text-brand-900">{textToList(form.modules).length}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-2">
                <p className="text-[9px] text-slate-400">Features</p>
                <p className="text-sm font-black text-brand-900">{textToList(form.key_features).length}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-slate-100 p-2 text-[10px]">
              {form.demo_video_url || hasVideo ? (
                <><Video className="h-3.5 w-3.5 text-emerald-600" /><span className="text-emerald-700">Demo video attached</span></>
              ) : (
                <><Video className="h-3.5 w-3.5 text-slate-400" /><span className="text-slate-500">No demo video</span></>
              )}
            </div>
          </div>
        </div>
      )}

      <p className="rounded-xl bg-amber-50 p-3 text-[10px] leading-5 text-amber-900">
        This is a local preview. Click <strong>Save project</strong> to publish changes to the live catalogue.
      </p>
    </div>
  );
};

const ProjectEditor = ({ project, categories, onClose, onSaved }) => {
  const isEdit = Boolean(project?.id);
  const [form, setForm] = useState(() => {
    if (!project?.id) return { ...EMPTY_FORM, category_id: categories[0]?.id || '' };
    return {
      ...EMPTY_FORM,
      ...project,
      ieee_year: String(project.ieee_year || new Date().getFullYear()),
      price: String(project.price ?? ''),
      original_price: project.original_price === null ? '' : String(project.original_price ?? ''),
      modules: listToText(project.modules),
      key_features: listToText(project.key_features),
      is_featured: Boolean(project.is_featured),
      is_active: Boolean(project.is_active),
    };
  });
  const [cardFile, setCardFile] = useState(null);
  const [videoFile, setVideoFile] = useState(null);
  const [paperFile, setPaperFile] = useState(null);
  const [sourceCodeFile, setSourceCodeFile] = useState(null);
  const [sourceFiles, setSourceFiles] = useState([]);
  const [screenshotFiles, setScreenshotFiles] = useState([]);
  const [existingFiles, setExistingFiles] = useState(project?.files || []);
  const [removedFileIds, setRemovedFileIds] = useState([]);
  const [cardPreview, setCardPreview] = useState(project?.image_url || '');
  const [previewTab, setPreviewTab] = useState('card');
  const [mobilePreview, setMobilePreview] = useState(false);
  const [codeTouched, setCodeTouched] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const objectUrls = useRef([]);

  useEffect(() => {
    if (!form.category_id && categories.length > 0) {
      setForm((prev) => ({ ...prev, category_id: categories[0].id }));
    }
  }, [categories, form.category_id]);

  useEffect(() => () => {
    objectUrls.current.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const createPreview = (file) => {
    const url = URL.createObjectURL(file);
    objectUrls.current.push(url);
    return url;
  };

  const updateField = (name, value) => setForm((prev) => ({ ...prev, [name]: value }));

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    const nextValue = type === 'checkbox' ? checked : value;
    setForm((prev) => {
      const next = { ...prev, [name]: nextValue };
      if (name === 'title' && !isEdit && !codeTouched && !prev.project_code) {
        next.project_code = makeCode(value);
      }
      return next;
    });
  };

  const category = categories.find((item) => String(item.id) === String(form.category_id));

  const handleSave = async (event) => {
    event.preventDefault();
    setError('');

    if (!form.project_code.trim() || !form.title.trim() || !form.category_id || !form.technology.trim()
      || !form.short_description.trim() || !form.abstract.trim()) {
      setError('Please complete the project code, title, category, technology, short description and abstract.');
      return;
    }

    const payload = new FormData();
    [
      'project_code', 'title', 'category_id', 'technology', 'ieee_year', 'price', 'original_price',
      'short_description', 'abstract', 'introduction', 'problem_statement', 'existing_system',
      'proposed_system', 'modules', 'key_features', 'software_requirements', 'hardware_requirements',
      'demo_video_url', 'base_paper_url', 'image_url',
    ].forEach((key) => payload.append(key, form[key] ?? ''));

    payload.append('is_featured', form.is_featured ? '1' : '0');
    payload.append('is_active', form.is_active ? '1' : '0');
    payload.append('delete_file_ids', JSON.stringify(removedFileIds));

    if (cardFile) payload.append('card_image', cardFile);
    if (videoFile) payload.append('video_file', videoFile);
    if (paperFile) payload.append('base_paper', paperFile);
    if (sourceCodeFile) payload.append('source_code', sourceCodeFile);
    sourceFiles.forEach((file) => payload.append('source_files', file));
    screenshotFiles.forEach((file) => payload.append('screenshots', file));

    setSaving(true);
    try {
      const response = isEdit
        ? await adminAPI.updateProject(project.id, payload)
        : await adminAPI.createProject(payload);
      onSaved(response.data, isEdit);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to save the project. Please check the details and try again.');
    } finally {
      setSaving(false);
    }
  };

  const removeExistingFile = (fileId) => {
    setRemovedFileIds((prev) => [...new Set([...prev, fileId])]);
    setExistingFiles((prev) => prev.filter((file) => file.id !== fileId));
  };

  const previewContent = (
    <PreviewPanel
      form={form}
      category={category}
      cardPreview={cardPreview}
      previewTab={previewTab}
      setPreviewTab={setPreviewTab}
      hasVideo={Boolean(form.demo_video_url || videoFile)}
    />
  );

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-brand-950/75 p-0 backdrop-blur-sm sm:p-4 animate-fadeIn">
      <div className="flex h-full w-full max-w-[1400px] flex-col overflow-hidden bg-slate-50 shadow-2xl sm:h-[94vh] sm:rounded-3xl sm:border sm:border-slate-200">
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 bg-white px-5 py-4 sm:px-7">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-accent-700">
              {isEdit ? `Editing ${project.project_code}` : 'Create a new project'}
            </p>
            <h2 className="mt-1 text-lg font-black text-brand-900 sm:text-xl">
              {isEdit ? 'Update project details' : 'Add project to the live catalogue'}
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Every saved change is reflected immediately on the public website.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="rounded-xl border border-slate-200 p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-brand-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="flex shrink-0 items-start gap-2 border-b border-rose-200 bg-rose-50 px-5 py-3 text-xs font-semibold text-rose-800 sm:px-7">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Body */}
        <div className="grid min-h-0 flex-1 overflow-hidden xl:grid-cols-[minmax(0,1fr)_360px]">
          <form
            id="project-editor-form"
            onSubmit={handleSave}
            className="min-h-0 space-y-7 overflow-y-auto px-5 py-6 sm:px-7"
          >
            <EditorSection icon={LayoutGrid} title="Basic information" description="Identity and catalogue placement">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="project_code">Project code *</label>
                  <input
                    id="project_code"
                    name="project_code"
                    value={form.project_code}
                    onChange={(event) => { setCodeTouched(true); handleChange(event); }}
                    className="input font-mono uppercase"
                    placeholder="IOT02"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="category_id">Category *</label>
                  <select
                    id="category_id"
                    name="category_id"
                    value={form.category_id}
                    onChange={handleChange}
                    className="input"
                  >
                    <option value="">Select a category</option>
                    {categories.map((item) => (
                      <option key={item.id} value={item.id}>{item.name}</option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="title">Project title *</label>
                  <input
                    id="title"
                    name="title"
                    value={form.title}
                    onChange={handleChange}
                    className="input"
                    placeholder="Enter the full IEEE project title"
                  />
                  <p className="mt-1 font-mono text-[10px] text-slate-400">
                    Public URL: /projects/{slugify(form.title, form.project_code)}
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="technology">Technologies *</label>
                  <input
                    id="technology"
                    name="technology"
                    value={form.technology}
                    onChange={handleChange}
                    className="input"
                    placeholder="React / Node.js / MySQL / ESP32"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="ieee_year">IEEE year</label>
                  <input
                    id="ieee_year"
                    name="ieee_year"
                    type="number"
                    min="2000"
                    max="2100"
                    value={form.ieee_year}
                    onChange={handleChange}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="short_description">Short description *</label>
                  <input
                    id="short_description"
                    name="short_description"
                    value={form.short_description}
                    onChange={handleChange}
                    className="input"
                    placeholder="One concise sentence for project cards"
                  />
                </div>
              </div>
            </EditorSection>

            <EditorSection icon={FileText} title="Project details" description="Full research content shown on the public detail page">
              <div className="grid gap-4">
                <div>
                  <label className="label" htmlFor="abstract">Abstract *</label>
                  <textarea id="abstract" name="abstract" rows={5} value={form.abstract} onChange={handleChange} className="input resize-y" />
                </div>
                <div>
                  <label className="label" htmlFor="introduction">Introduction</label>
                  <textarea id="introduction" name="introduction" rows={4} value={form.introduction} onChange={handleChange} className="input resize-y" />
                </div>
                <div>
                  <label className="label" htmlFor="problem_statement">Problem statement</label>
                  <textarea id="problem_statement" name="problem_statement" rows={3} value={form.problem_statement} onChange={handleChange} className="input resize-y" />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="existing_system">Existing system</label>
                    <textarea id="existing_system" name="existing_system" rows={4} value={form.existing_system} onChange={handleChange} className="input resize-y" />
                  </div>
                  <div>
                    <label className="label" htmlFor="proposed_system">Proposed system</label>
                    <textarea id="proposed_system" name="proposed_system" rows={4} value={form.proposed_system} onChange={handleChange} className="input resize-y" />
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="modules">Modules <span className="font-normal text-slate-400">(one per line)</span></label>
                    <textarea id="modules" name="modules" rows={6} value={form.modules} onChange={handleChange} className="input resize-y font-mono text-xs" placeholder={'User authentication\nSensor telemetry module\nAlert dashboard'} />
                  </div>
                  <div>
                    <label className="label" htmlFor="key_features">Key features <span className="font-normal text-slate-400">(one per line)</span></label>
                    <textarea id="key_features" name="key_features" rows={6} value={form.key_features} onChange={handleChange} className="input resize-y font-mono text-xs" placeholder={'Real-time monitoring\nSecure role-based access'} />
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="software_requirements">Software requirements</label>
                    <textarea id="software_requirements" name="software_requirements" rows={4} value={form.software_requirements} onChange={handleChange} className="input resize-y" />
                  </div>
                  <div>
                    <label className="label" htmlFor="hardware_requirements">Hardware requirements</label>
                    <textarea id="hardware_requirements" name="hardware_requirements" rows={4} value={form.hardware_requirements} onChange={handleChange} className="input resize-y" />
                  </div>
                </div>
              </div>
            </EditorSection>

            <EditorSection icon={ImageIcon} title="Media & resources" description="Card image, screenshots, demo video and base paper">
              <div className="space-y-5">
                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="text-xs font-bold text-brand-900">Project card image</p>
                  <p className="mt-0.5 text-[10px] text-slate-500">Shown on the catalogue cards and homepage. JPG, PNG or WEBP.</p>
                  <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="h-20 w-32 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                      {cardPreview ? (
                        <img src={cardPreview} alt="Card preview" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full items-center justify-center text-slate-400"><ImageIcon className="h-6 w-6" /></div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-wrap gap-2">
                      <label className="btn-outline !px-3 !py-2 text-[11px]">
                        <UploadCloud className="h-4 w-4" />
                        {cardPreview ? 'Replace image' : 'Upload image'}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          hidden
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (!file) return;
                            setCardFile(file);
                            setCardPreview(createPreview(file));
                            event.target.value = '';
                          }}
                        />
                      </label>
                      {(cardPreview || cardFile) && (
                        <button
                          type="button"
                          onClick={() => { setCardFile(null); setCardPreview(''); updateField('image_url', ''); }}
                          className="btn-outline !px-3 !py-2 text-[11px] text-rose-600 hover:border-rose-300 hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" /> Remove
                        </button>
                      )}
                      {cardFile && <span className="self-center text-[10px] font-semibold text-emerald-700">{cardFile.name}</span>}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center gap-2">
                    <Video className="h-4 w-4 text-accent-600" />
                    <p className="text-xs font-bold text-brand-900">Demo video</p>
                  </div>
                  <p className="mt-0.5 text-[10px] text-slate-500">Paste a YouTube/Vimeo link or upload an MP4/WEBM file.</p>
                  <div className="mt-3 space-y-2">
                    <input
                      name="demo_video_url"
                      value={form.demo_video_url}
                      onChange={(event) => { setVideoFile(null); handleChange(event); }}
                      className="input"
                      placeholder="https://www.youtube.com/watch?v=..."
                    />
                    <div className="flex flex-wrap gap-2">
                      <label className="btn-outline !px-3 !py-2 text-[11px]">
                        <UploadCloud className="h-4 w-4" /> Upload video
                        <input
                          type="file"
                          accept="video/mp4,video/webm,video/ogg,video/quicktime"
                          hidden
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (!file) return;
                            setVideoFile(file);
                            updateField('demo_video_url', '');
                            event.target.value = '';
                          }}
                        />
                      </label>
                      {(form.demo_video_url || videoFile) && (
                        <button
                          type="button"
                          onClick={() => { setVideoFile(null); updateField('demo_video_url', ''); }}
                          className="btn-outline !px-3 !py-2 text-[11px] text-rose-600 hover:border-rose-300 hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" /> Remove video
                        </button>
                      )}
                      {videoFile && <span className="self-center text-[10px] font-semibold text-emerald-700">{videoFile.name} ({formatBytes(videoFile.size)})</span>}
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 p-4">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-rose-600" />
                      <p className="text-xs font-bold text-brand-900">IEEE base paper</p>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <label className="btn-outline !px-3 !py-2 text-[11px]">
                        <UploadCloud className="h-4 w-4" /> {form.base_paper_url || paperFile ? 'Replace PDF' : 'Upload PDF'}
                        <input
                          type="file"
                          accept="application/pdf"
                          hidden
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (!file) return;
                            setPaperFile(file);
                            event.target.value = '';
                          }}
                        />
                      </label>
                      {(form.base_paper_url || paperFile) && (
                        <button
                          type="button"
                          onClick={() => { setPaperFile(null); updateField('base_paper_url', ''); }}
                          className="btn-outline !px-3 !py-2 text-[11px] text-rose-600 hover:border-rose-300 hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" /> Remove
                        </button>
                      )}
                    </div>
                    {paperFile && <p className="mt-2 text-[10px] font-semibold text-emerald-700">{paperFile.name}</p>}
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4">
                    <div className="flex items-center gap-2">
                      <ImageIcon className="h-4 w-4 text-accent-600" />
                      <p className="text-xs font-bold text-brand-900">Screenshots</p>
                    </div>
                    <label className="btn-outline mt-3 !px-3 !py-2 text-[11px]">
                      <UploadCloud className="h-4 w-4" /> Add screenshots
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        hidden
                        onChange={(event) => {
                          const files = Array.from(event.target.files || []);
                          if (files.length) setScreenshotFiles((prev) => [...prev, ...files].slice(0, 12));
                          event.target.value = '';
                        }}
                      />
                    </label>
                    {screenshotFiles.length > 0 && (
                      <ul className="mt-2 space-y-1">
                        {screenshotFiles.map((file, index) => (
                          <li key={`${file.name}-${index}`} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2 py-1 text-[10px]">
                            <span className="truncate text-slate-600">{file.name}</span>
                            <button
                              type="button"
                              onClick={() => setScreenshotFiles((prev) => prev.filter((_, itemIndex) => itemIndex !== index))}
                              className="text-rose-500 hover:text-rose-700"
                              aria-label={`Remove ${file.name}`}
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                {existingFiles.length > 0 && (
                  <div>
                    <p className="mb-2 text-[10px] font-black uppercase tracking-wider text-slate-500">Attached files</p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {existingFiles.map((file) => (
                        <div key={file.id} className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white">
                          {file.file_type === 'screenshot' ? (
                            <img src={file.url} alt={file.file_name} className="aspect-video w-full object-cover" />
                          ) : (
                            <div className="flex aspect-video items-center justify-center bg-slate-100 text-slate-400">
                              <FileText className="h-6 w-6" />
                            </div>
                          )}
                          <div className="flex items-center justify-between gap-1 p-2">
                            <span className="truncate text-[9px] font-semibold text-slate-600">{file.file_name}</span>
                            <button
                              type="button"
                              onClick={() => removeExistingFile(file.id)}
                              className="shrink-0 text-rose-500 hover:text-rose-700"
                              aria-label={`Delete ${file.file_name}`}
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </EditorSection>

            <EditorSection icon={FileText} title="Student downloads" description="Private source package and IEEE paper files served only after payment verification">
              <div className="space-y-5">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
                  <p className="text-xs font-bold text-brand-900">Complete source code ZIP</p>
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    Upload one ZIP containing the full project (frontend, backend, database, configuration and documentation).
                    Verified students receive this exact archive.
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <label className="btn-outline !px-3 !py-2 text-[11px]">
                      <UploadCloud className="h-4 w-4" />
                      {sourceCodeFile ? 'Replace ZIP' : 'Upload source ZIP'}
                      <input
                        type="file"
                        accept=".zip,application/zip,application/x-zip-compressed"
                        hidden
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (!file) return;
                          setSourceCodeFile(file);
                          event.target.value = '';
                        }}
                      />
                    </label>
                    {sourceCodeFile && (
                      <>
                        <span className="text-[10px] font-semibold text-emerald-700">{sourceCodeFile.name}</span>
                        <button
                          type="button"
                          onClick={() => setSourceCodeFile(null)}
                          className="text-rose-500 hover:text-rose-700"
                          aria-label="Remove selected source ZIP"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                  {existingFiles.some((file) => file.file_type === 'source_code' && /\.zip$/i.test(file.file_name)) && (
                    <p className="mt-2 text-[10px] font-semibold text-emerald-700">
                      A source ZIP is already attached. Uploading a new one replaces it.
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="text-xs font-bold text-brand-900">Individual project files</p>
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    Optional: add frontend, backend, SQL, configuration or documentation files separately.
                    They are bundled into a ZIP for the student when no complete ZIP is uploaded.
                  </p>
                  <label className="btn-outline mt-3 !px-3 !py-2 text-[11px]">
                    <UploadCloud className="h-4 w-4" /> Add files
                    <input
                      type="file"
                      multiple
                      hidden
                      onChange={(event) => {
                        const files = Array.from(event.target.files || []);
                        if (files.length) setSourceFiles((prev) => [...prev, ...files].slice(0, 30));
                        event.target.value = '';
                      }}
                    />
                  </label>
                  {sourceFiles.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {sourceFiles.map((file, index) => (
                        <li key={`${file.name}-${index}`} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2 py-1 text-[10px]">
                          <span className="truncate text-slate-600">{file.name}</span>
                          <button
                            type="button"
                            onClick={() => setSourceFiles((prev) => prev.filter((_, itemIndex) => itemIndex !== index))}
                            className="shrink-0 text-rose-500 hover:text-rose-700"
                            aria-label={`Remove ${file.name}`}
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {existingFiles.some((file) => file.file_type === 'source_code') && (
                  <div>
                    <p className="mb-2 text-[10px] font-black uppercase tracking-wider text-slate-500">Attached source files</p>
                    <ul className="space-y-1">
                      {existingFiles
                        .filter((file) => file.file_type === 'source_code')
                        .map((file) => (
                          <li key={file.id} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-1.5 text-[10px]">
                            <span className="truncate text-slate-600">{file.file_name}</span>
                            <button
                              type="button"
                              onClick={() => removeExistingFile(file.id)}
                              className="shrink-0 text-rose-500 hover:text-rose-700"
                              aria-label={`Delete ${file.file_name}`}
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </li>
                        ))}
                    </ul>
                  </div>
                )}
              </div>
            </EditorSection>

            <EditorSection icon={FileText} title="Pricing & visibility" description="Control package price and public availability">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="price">Selling price (₹) *</label>
                  <input id="price" name="price" type="number" min="0" step="1" value={form.price} onChange={handleChange} className="input" />
                </div>
                <div>
                  <label className="label" htmlFor="original_price">Original / list price (₹)</label>
                  <input id="original_price" name="original_price" type="number" min="0" step="1" value={form.original_price} onChange={handleChange} className="input" />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <ToggleField
                  icon={Sparkles}
                  label="Featured project"
                  description="Show in the featured section and sort first."
                  checked={form.is_featured}
                  onChange={(value) => updateField('is_featured', value)}
                />
                <ToggleField
                  icon={Eye}
                  label="Visible on website"
                  description="Hidden projects stay in the admin catalogue."
                  checked={form.is_active}
                  onChange={(value) => updateField('is_active', value)}
                />
              </div>
            </EditorSection>
          </form>

          <aside className="hidden min-h-0 overflow-y-auto border-l border-slate-200 bg-slate-100/70 p-5 xl:block">
            {previewContent}
          </aside>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200 bg-white px-5 py-3 sm:px-7">
          <button type="button" onClick={() => setMobilePreview(true)} className="btn-outline !px-3 !py-2 text-[11px] xl:hidden">
            <Eye className="h-4 w-4" /> Live preview
          </button>
          <p className="hidden text-[10px] text-slate-400 xl:block">
            {isEdit ? 'Changes publish immediately after saving.' : 'New projects appear in the catalogue after saving.'}
          </p>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="btn-outline !px-4 !py-2 text-xs">Cancel</button>
            <button
              type="submit"
              form="project-editor-form"
              disabled={saving}
              className="btn-primary !px-5 !py-2 text-xs disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saving ? 'Saving...' : 'Save project'}
            </button>
          </div>
        </div>

        {mobilePreview && (
          <div className="absolute inset-0 z-10 overflow-y-auto bg-slate-100 p-5 xl:hidden">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-black text-brand-900">Live preview</h3>
              <button type="button" onClick={() => setMobilePreview(false)} className="btn-outline !px-3 !py-1.5 text-[11px]">
                <X className="h-3.5 w-3.5" /> Close preview
              </button>
            </div>
            {previewContent}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProjectEditor;
