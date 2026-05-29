'use client';

import { Download, Trash2, X, Shield, User } from 'lucide-react';
import type { DocumentItem } from '@/services/documents.service';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { formatDate, formatRelative } from '@/lib/formatters';
import { resolveDocumentFileUrl } from '@/lib/documentUrls';
import { ROLE_LABELS } from '@/lib/constants';
import { cn } from '@/lib/utils';

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function visibilityLabel(roles: string[]): string {
  if (!roles.length) return 'Everyone';
  if (roles.length <= 2) return roles.map((r) => ROLE_LABELS[r] ?? r).join(', ');
  return `${roles.length} roles`;
}

type DocumentDetailDrawerProps = {
  doc: DocumentItem | null;
  onClose: () => void;
  onDelete?: () => void;
  deleting?: boolean;
};

export function DocumentDetailDrawer({ doc, onClose, onDelete, deleting }: DocumentDetailDrawerProps) {
  if (!doc) return null;

  const downloadUrl = resolveDocumentFileUrl(doc.fileUrl);
  const uploaderName = doc.uploadedBy?.member
    ? `${doc.uploadedBy.member.firstName} ${doc.uploadedBy.member.lastName}`
    : doc.uploadedBy?.email ?? 'Unknown';

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button type="button" className="absolute inset-0 bg-black/40" onClick={onClose} aria-label="Close" />
      <div className="relative w-full max-w-md h-full bg-[var(--card)] border-l border-[var(--border)] shadow-2xl flex flex-col">
        <div className="flex items-start justify-between border-b border-[var(--border)] px-5 py-4">
          <div className="min-w-0 pr-4">
            <h2 className="text-lg font-semibold truncate">{doc.title}</h2>
            <div className="flex flex-wrap gap-2 mt-2">
              <StatusBadge status={doc.category} />
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 dark:bg-white/10 px-2 py-0.5 text-xs text-slate-600 dark:text-slate-300">
                <Shield className="h-3 w-3" />
                {visibilityLabel(doc.visibleToRoles ?? [])}
              </span>
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-white/5 shrink-0">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5 text-sm">
          {doc.description && (
            <div>
              <h3 className="text-xs font-semibold uppercase text-slate-500 mb-1">Description</h3>
              <p className="text-slate-600 dark:text-slate-300">{doc.description}</p>
            </div>
          )}

          <dl className="grid grid-cols-2 gap-3">
            <div>
              <dt className="text-xs text-slate-500">File</dt>
              <dd className="font-medium truncate">{doc.fileName}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Size</dt>
              <dd>{formatFileSize(doc.fileSize)}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Uploaded</dt>
              <dd>{formatDate(doc.createdAt)}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Updated</dt>
              <dd>{formatRelative(doc.updatedAt)}</dd>
            </div>
          </dl>

          <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] p-3">
            <User className="h-4 w-4 text-slate-400 shrink-0" />
            <div>
              <div className="text-xs text-slate-500">Uploaded by</div>
              <div className="font-medium">{uploaderName}</div>
              {doc.uploadedBy?.role && (
                <div className="text-xs text-slate-500">{ROLE_LABELS[doc.uploadedBy.role] ?? doc.uploadedBy.role}</div>
              )}
            </div>
          </div>

          {doc.tags.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase text-slate-500 mb-2">Tags</h3>
              <div className="flex flex-wrap gap-1">
                {doc.tags.map((tag) => (
                  <span key={tag} className="rounded-md bg-slate-100 dark:bg-white/10 px-2 py-0.5 text-xs">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-[var(--border)] p-4 flex flex-col gap-2">
          <a
            href={downloadUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              'inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent-400)] px-4 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-300)]',
            )}
          >
            <Download className="h-4 w-4" />
            Open / Download
          </a>
          {doc.canDelete && onDelete && (
            <button
              type="button"
              onClick={onDelete}
              disabled={deleting}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400 disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
              {deleting ? 'Deleting…' : 'Delete document'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
