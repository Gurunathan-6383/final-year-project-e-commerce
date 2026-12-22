import React, { useState } from 'react';
import { adminAPI } from '../../services/api';
import ConfirmDialog from './ConfirmDialog';
import {
  Plus, Pencil, Trash2, Save, X, Tags, Loader2,
  Eye, EyeOff, Layers,
} from 'lucide-react';
const EMPTY_FORM = {
  name: '',
  slug: '',
  description: '',
  icon: 'Layers',
  display_order: '0',
  is_active: true,
};
const CategoryManager = ({ categories, onRefresh, notify }) => {
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const updateField = (name, value) => setForm((prev) => ({ ...prev, [name]: value }));
  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setError('');
  };
  const handleEdit = (category) => {
    setEditingId(category.id);
    setForm({
      name: category.name || '',
      slug: category.slug || '',
      description: category.description || '',
      icon: category.icon || 'Layers',
      display_order: String(category.display_order ?? 0),
      is_active: Boolean(category.is_active),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (!form.name.trim()) {
      setError('Category name is required.');
      return;
    }
    setBusy(true);
    try {
      const response = editingId
        ? await adminAPI.updateCategory(editingId, form)
        : await adminAPI.createCategory(form);
      notify(response.data.message);
      resetForm();
      await onRefresh();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to save this category.');
    } finally {
      setBusy(false);
    }
  };
  const handleToggle = async (category) => {
    try {
      const response = await adminAPI.updateCategory(category.id, { is_active: category.is_active ? 0 : 1 });
      notify(response.data.message);
      await onRefresh();
    } catch (err) {
      notify(err.response?.data?.message || 'Unable to update category visibility.', 'error');
    }
  };
  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const response = await adminAPI.deleteCategory(deleteTarget.id);
      notify(response.data.message);
      setDeleteTarget(null);
      if (editingId === deleteTarget.id) resetForm();
      await onRefresh();
    } catch (err) {
      notify(err.response?.data?.message || 'Unable to delete category.', 'error');
      setDeleteTarget(null);
    }
  };
  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="surface p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-accent-50 p-2 text-accent-700"><Tags className="h-4 w-4" /></span>
            <div>
              <h2 className="text-sm font-black text-brand-900">
                {editingId ? 'Edit category' : 'Add a new category'}
              </h2>
              <p className="text-[11px] text-slate-500">Categories appear in public project filters and project forms.</p>
            </div>
          </div>
          {editingId && (
            <button type="button" onClick={resetForm} className="btn-outline !px-3 !py-2 text-[11px]">
              <X className="h-3.5 w-3.5" /> Cancel edit
            </button>
          )}
        </div>
        {error && (
          <p className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{error}</p>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="label" htmlFor="category-name">Name *</label>
            <input
              id="category-name"
              value={form.name}
              onChange={(event) => {
                const value = event.target.value;
                setForm((prev) => ({
                  ...prev,
                  name: value,
                  slug: editingId ? prev.slug : value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, ''),
                }));
              }}
              className="input"
              placeholder="IoT Projects"
            />
          </div>
          <div>
            <label className="label" htmlFor="category-slug">Slug</label>
            <input
              id="category-slug"
              value={form.slug}
              onChange={(event) => updateField('slug', event.target.value)}
              className="input font-mono text-xs"
              placeholder="iot-projects"
            />
          </div>
          <div>
            <label className="label" htmlFor="category-icon">Icon name</label>
            <input
              id="category-icon"
              value={form.icon}
              onChange={(event) => updateField('icon', event.target.value)}
              list="admin-icon-options"
              className="input"
            />
            <datalist id="admin-icon-options">
              {['Layers', 'Brain', 'Cpu', 'Wifi', 'Smartphone', 'Globe', 'Zap', 'Code', 'Coffee', 'Microchip'].map((icon) => (
                <option key={icon} value={icon} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="label" htmlFor="category-order">Display order</label>
            <input
              id="category-order"
              type="number"
              value={form.display_order}
              onChange={(event) => updateField('display_order', event.target.value)}
              className="input"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="label" htmlFor="category-description">Description</label>
            <input
              id="category-description"
              value={form.description}
              onChange={(event) => updateField('description', event.target.value)}
              className="input"
              placeholder="Short description shown with the category"
            />
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => updateField('is_active', !form.is_active)}
              className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition-colors ${
                form.is_active
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-slate-200 bg-slate-50 text-slate-500'
              }`}
            >
              {form.is_active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              {form.is_active ? 'Active / visible' : 'Inactive / hidden'}
            </button>
          </div>
        </div>
        <div className="mt-5 flex justify-end">
          <button type="submit" disabled={busy} className="btn-primary !px-5 !py-2 text-xs disabled:opacity-60">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : editingId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {editingId ? 'Update category' : 'Create category'}
          </button>
        </div>
      </form>
      <div className="surface overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-sm font-black text-brand-900">Existing categories ({categories.length})</h2>
          <p className="text-[11px] text-slate-500">Original categories are preserved. Inactive categories disappear from public filters.</p>
        </div>
        <div className="divide-y divide-slate-100">
          {categories.map((category) => (
            <div key={category.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-start gap-3">
                <span className="mt-0.5 rounded-lg bg-slate-100 p-2 text-slate-500">
                  <Layers className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-black text-brand-900">{category.name}</p>
                    <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${
                      category.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                    }`}>
                      {category.is_active ? 'Active' : 'Hidden'}
                    </span>
                    <span className="rounded-full bg-accent-50 px-2 py-0.5 text-[9px] font-bold text-accent-700">
                      {category.project_count || 0} projects
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-[10px] text-slate-400">/{category.slug}</p>
                  {category.description && <p className="mt-1 line-clamp-1 text-[10px] text-slate-500">{category.description}</p>}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggle(category)}
                  className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-brand-800"
                  title={category.is_active ? 'Hide category' : 'Show category'}
                >
                  {category.is_active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => handleEdit(category)}
                  className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-accent-50 hover:text-accent-700"
                  title="Edit category"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(category)}
                  className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                  title="Delete category"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this category?"
        message={`“${deleteTarget?.name || ''}” can only be deleted while it has no projects. This action cannot be undone.`}
        confirmLabel="Delete category"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
};
export default CategoryManager;