'use client';

import { useMemo, useState } from 'react';
import { Upload, Link2, X, Shield } from 'lucide-react';
import {
  DOCUMENT_CATEGORIES,
  DOCUMENT_VISIBILITY_PRESETS,
  ROLE_LABELS,
  SYSTEM_ROLES,
} from '@/lib/constants';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

type UploadDocumentModalProps = {
  open: boolean;
  submitting?: boolean;
  onClose: () => void;
  onSubmitFile: (formData: FormData) => void;
  onSubmitLink: (body: Record<string, unknown>) => void;
};

export function UploadDocumentModal({
  open,
  submitting,
  onClose,
  onSubmitFile,
  onSubmitLink,
}: UploadDocumentModalProps) {
  const [mode, setMode] = useState<'file' | 'link'>('file');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('OTHER');
  const [tags, setTags] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [fileUrl, setFileUrl] = useState('');
  const [mimeType, setMimeType] = useState('application/pdf');
  const [visibilityPreset, setVisibilityPreset] = useState<string>('ALL');
  const [customRoles, setCustomRoles] = useState<string[]>([]);

  const visibleToRoles = useMemo(() => {
    const preset = DOCUMENT_VISIBILITY_PRESETS.find((p) => p.id === visibilityPreset);
    if (!preset) return [];
    if (preset.id === 'CUSTOM') return customRoles;
    return [...preset.roles];
  }, [visibilityPreset, customRoles]);

  if (!open) return null;

  function toggleCustomRole(role: string) {
    setCustomRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role],
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (visibilityPreset === 'CUSTOM' && customRoles.length === 0) {
      toast.error('Select at least one role for custom visibility.');
      return;
    }
    if (mode === 'file') {
      if (!file) return;
      const fd = new FormData();
      fd.append('file', file);
      fd.append('title', title.trim());
      fd.append('category', category);
      if (description.trim()) fd.append('description', description.trim());
      if (tags.trim()) fd.append('tags', tags);
      fd.append('visibleToRoles', JSON.stringify(visibleToRoles));
      onSubmitFile(fd);
      return;
    }
    onSubmitLink({
      title: title.trim(),
      category,
      fileUrl: fileUrl.trim(),
      fileName: file?.name || title.trim(),
      fileSize: 0,
      mimeType,
      ...(description.trim() ? { description: description.trim() } : {}),
      ...(tags.trim() ? { tags: tags.split(',').map((t) => t.trim()).filter(Boolean) } : {}),
      visibleToRoles,
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-xl rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-xl max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold">Upload document</h2>
            <p className="text-sm text-slate-500">Store a file on the server or link an external URL.</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-white/5">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form id="upload-document-form" onSubmit={handleSubmit} className="overflow-y-auto flex-1 px-6 py-4 space-y-4">
          <div className="inline-flex rounded-lg border border-[var(--border)] p-0.5 w-full">
            <button
              type="button"
              onClick={() => setMode('file')}
              className={cn(
                'flex-1 flex items-center justify-center gap-1.5 rounded-md py-2 text-sm font-medium',
                mode === 'file' ? 'bg-[var(--accent-400)] text-white' : 'text-slate-500',
              )}
            >
              <Upload className="h-4 w-4" /> Upload file
            </button>
            <button
              type="button"
              onClick={() => setMode('link')}
              className={cn(
                'flex-1 flex items-center justify-center gap-1.5 rounded-md py-2 text-sm font-medium',
                mode === 'link' ? 'bg-[var(--accent-400)] text-white' : 'text-slate-500',
              )}
            >
              <Link2 className="h-4 w-4" /> External link
            </button>
          </div>

          {mode === 'file' ? (
            <div>
              <label className="block text-sm font-medium mb-1">File *</label>
              <input
                required
                type="file"
                accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null;
                  setFile(f);
                  if (f && !title) setTitle(f.name.replace(/\.[^.]+$/, ''));
                  if (f?.type) setMimeType(f.type);
                }}
                className="w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--accent-400)]/10 file:px-3 file:py-2 file:text-sm file:font-medium file:text-[var(--accent-500)]"
              />
              <p className="text-xs text-slate-500 mt-1">PDF, Word, Excel, CSV, or images · max 25 MB</p>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium mb-1">File URL *</label>
                <input
                  required
                  type="url"
                  value={fileUrl}
                  onChange={(e) => setFileUrl(e.target.value)}
                  placeholder="https://…"
                  className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">File type</label>
                <select
                  value={mimeType}
                  onChange={(e) => setMimeType(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm"
                >
                  <option value="application/pdf">PDF</option>
                  <option value="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet">Excel</option>
                  <option value="application/vnd.openxmlformats-officedocument.wordprocessingml.document">Word</option>
                  <option value="text/csv">CSV</option>
                  <option value="image/jpeg">Image</option>
                </select>
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-1">Title *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm resize-none outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm"
            >
              {DOCUMENT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c.charAt(0) + c.slice(1).toLowerCase()}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-xl border border-[var(--border)] p-4 space-y-3 bg-slate-50/50 dark:bg-white/[.02]">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Shield className="h-4 w-4 text-[var(--accent-500)]" />
              Who can view this document?
            </div>
            <div className="space-y-2">
              {DOCUMENT_VISIBILITY_PRESETS.map((p) => (
                <label
                  key={p.id}
                  className={cn(
                    'flex items-start gap-3 rounded-lg border p-3 cursor-pointer transition-colors',
                    visibilityPreset === p.id
                      ? 'border-[var(--accent-400)] bg-[var(--accent-400)]/5'
                      : 'border-[var(--border)] hover:bg-slate-50 dark:hover:bg-white/5',
                  )}
                >
                  <input
                    type="radio"
                    name="visibility"
                    checked={visibilityPreset === p.id}
                    onChange={() => setVisibilityPreset(p.id)}
                    className="mt-0.5"
                  />
                  <div>
                    <div className="text-sm font-medium">{p.label}</div>
                    <div className="text-xs text-slate-500">{p.description}</div>
                  </div>
                </label>
              ))}
            </div>
            {visibilityPreset === 'CUSTOM' && (
              <div className="flex flex-wrap gap-2 pt-1">
                {SYSTEM_ROLES.map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => toggleCustomRole(role)}
                    className={cn(
                      'rounded-full px-2.5 py-1 text-xs font-medium border transition-colors',
                      customRoles.includes(role)
                        ? 'border-[var(--accent-400)] bg-[var(--accent-400)]/10 text-[var(--accent-500)]'
                        : 'border-[var(--border)] text-slate-500',
                    )}
                  >
                    {ROLE_LABELS[role] ?? role}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Tags (comma-separated)</label>
            <input
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="budget, 2026"
              className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
            />
          </div>
        </form>

        <div className="flex justify-end gap-3 border-t border-[var(--border)] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-medium hover:bg-slate-50 dark:hover:bg-white/5"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="upload-document-form"
            disabled={submitting || (mode === 'file' && !file)}
            className="rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)] disabled:opacity-50"
          >
            {submitting ? 'Saving…' : 'Save document'}
          </button>
        </div>
      </div>
    </div>
  );
}
