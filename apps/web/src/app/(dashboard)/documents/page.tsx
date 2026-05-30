'use client';

import { useState } from 'react';

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  CHOIR_PRESIDENT: "Choir President",
  TREASURER: "Treasurer",
  SECRETARY: "Secretary",
  CHOIR_TRAINER: "Choir Trainer",
  DEPARTMENT_LEADER: "Department Leader",
  MEMBER: "Member"
};
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  CHOIR_PRESIDENT: "Choir President",
  TREASURER: "Treasurer",
  SECRETARY: "Secretary",
  CHOIR_TRAINER: "Choir Trainer",
  DEPARTMENT_LEADER: "Department Leader",
  MEMBER: "Member"
};
import {

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  CHOIR_PRESIDENT: "Choir President",
  TREASURER: "Treasurer",
  SECRETARY: "Secretary",
  CHOIR_TRAINER: "Choir Trainer",
  DEPARTMENT_LEADER: "Department Leader",
  MEMBER: "Member"
};
  Plus, Search, Eye, Trash2, FileText, FileSpreadsheet, File, Tag,
} from 'lucide-react';
import {

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  CHOIR_PRESIDENT: "Choir President",
  TREASURER: "Treasurer",
  SECRETARY: "Secretary",
  CHOIR_TRAINER: "Choir Trainer",
  DEPARTMENT_LEADER: "Department Leader",
  MEMBER: "Member"
};
  listDocuments,
  uploadDocumentFile,
  createDocumentLink,
  deleteDocument,
} from '@/services/documents.service';
import type { DocumentItem, DocumentListParams } from '@/services/documents.service';

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  CHOIR_PRESIDENT: "Choir President",
  TREASURER: "Treasurer",
  SECRETARY: "Secretary",
  CHOIR_TRAINER: "Choir Trainer",
  DEPARTMENT_LEADER: "Department Leader",
  MEMBER: "Member"
};
import { UploadDocumentModal } from '@/components/documents/UploadDocumentModal';

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  CHOIR_PRESIDENT: "Choir President",
  TREASURER: "Treasurer",
  SECRETARY: "Secretary",
  CHOIR_TRAINER: "Choir Trainer",
  DEPARTMENT_LEADER: "Department Leader",
  MEMBER: "Member"
};
import { DocumentDetailDrawer } from '@/components/documents/DocumentDetailDrawer';

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  CHOIR_PRESIDENT: "Choir President",
  TREASURER: "Treasurer",
  SECRETARY: "Secretary",
  CHOIR_TRAINER: "Choir Trainer",
  DEPARTMENT_LEADER: "Department Leader",
  MEMBER: "Member"
};
import { PageHeader } from '@/components/shared/PageHeader';

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  CHOIR_PRESIDENT: "Choir President",
  TREASURER: "Treasurer",
  SECRETARY: "Secretary",
  CHOIR_TRAINER: "Choir Trainer",
  DEPARTMENT_LEADER: "Department Leader",
  MEMBER: "Member"
};
import { StatusBadge } from '@/components/shared/StatusBadge';

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  CHOIR_PRESIDENT: "Choir President",
  TREASURER: "Treasurer",
  SECRETARY: "Secretary",
  CHOIR_TRAINER: "Choir Trainer",
  DEPARTMENT_LEADER: "Department Leader",
  MEMBER: "Member"
};
import { EmptyState } from '@/components/shared/EmptyState';

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  CHOIR_PRESIDENT: "Choir President",
  TREASURER: "Treasurer",
  SECRETARY: "Secretary",
  CHOIR_TRAINER: "Choir Trainer",
  DEPARTMENT_LEADER: "Department Leader",
  MEMBER: "Member"
};
import { CardSkeleton } from '@/components/shared/LoadingSkeleton';

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  CHOIR_PRESIDENT: "Choir President",
  TREASURER: "Treasurer",
  SECRETARY: "Secretary",
  CHOIR_TRAINER: "Choir Trainer",
  DEPARTMENT_LEADER: "Department Leader",
  MEMBER: "Member"
};
import { formatRelative } from '@/lib/formatters';

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  CHOIR_PRESIDENT: "Choir President",
  TREASURER: "Treasurer",
  SECRETARY: "Secretary",
  CHOIR_TRAINER: "Choir Trainer",
  DEPARTMENT_LEADER: "Department Leader",
  MEMBER: "Member"
};
import { resolveDocumentFileUrl } from '@/lib/documentUrls';

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  CHOIR_PRESIDENT: "Choir President",
  TREASURER: "Treasurer",
  SECRETARY: "Secretary",
  CHOIR_TRAINER: "Choir Trainer",
  DEPARTMENT_LEADER: "Department Leader",
  MEMBER: "Member"
};
import { DOCUMENT_CATEGORIES, ROLE_LABELS } from '@/lib/constants';

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  CHOIR_PRESIDENT: "Choir President",
  TREASURER: "Treasurer",
  SECRETARY: "Secretary",
  CHOIR_TRAINER: "Choir Trainer",
  DEPARTMENT_LEADER: "Department Leader",
  MEMBER: "Member"
};
import { getApiErrorMessage } from '@/lib/apiErrors';

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  CHOIR_PRESIDENT: "Choir President",
  TREASURER: "Treasurer",
  SECRETARY: "Secretary",
  CHOIR_TRAINER: "Choir Trainer",
  DEPARTMENT_LEADER: "Department Leader",
  MEMBER: "Member"
};
import { cn } from '@/lib/utils';

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  CHOIR_PRESIDENT: "Choir President",
  TREASURER: "Treasurer",
  SECRETARY: "Secretary",
  CHOIR_TRAINER: "Choir Trainer",
  DEPARTMENT_LEADER: "Department Leader",
  MEMBER: "Member"
};
import { toast } from 'sonner';

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  CHOIR_PRESIDENT: "Choir President",
  TREASURER: "Treasurer",
  SECRETARY: "Secretary",
  CHOIR_TRAINER: "Choir Trainer",
  DEPARTMENT_LEADER: "Department Leader",
  MEMBER: "Member"
};

const CATEGORY_TABS = ['ALL', ...DOCUMENT_CATEGORIES] as const;

function getFileIcon(mimeType: string) {
  if (mimeType.includes('pdf')) return { icon: FileText, color: 'text-red-500 bg-red-50 dark:bg-red-900/20' };
  if (mimeType.includes('spreadsheet') || mimeType.includes('excel') || mimeType.includes('csv'))
    return { icon: FileSpreadsheet, color: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-900/20' };
  if (mimeType.includes('word') || mimeType.includes('document'))
    return { icon: FileText, color: 'text-blue-500 bg-blue-50 dark:bg-blue-900/20' };
  return { icon: File, color: 'text-slate-500 bg-slate-50 dark:bg-slate-800' };
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function visibilityShort(roles: string[]): string {
  if (!roles?.length) return 'Everyone';
  if (roles.length === 1) return (ROLE_LABELS as any)[roles[0]] ?? roles[0] ?? roles[0];
  return `${roles.length} roles`;
}

export default function DocumentsPage() {
  const queryClient = useQueryClient();
  const [category, setCategory] = useState('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [viewDoc, setViewDoc] = useState<DocumentItem | null>(null);

  const params: DocumentListParams = {
    page,
    pageSize: 12,
    ...(category !== 'ALL' ? { category } : {}),
    ...(search ? { search } : {}),
  };

  const { data, isLoading } = useQuery({
    queryKey: ['documents', params],
    queryFn: () => listDocuments(params),
  });

  const uploadMut = useMutation({
    mutationFn: uploadDocumentFile,
    onSuccess: () => {
      toast.success('Document saved');
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      setShowForm(false);
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Failed to upload document')),
  });

  const linkMut = useMutation({
    mutationFn: createDocumentLink,
    onSuccess: () => {
      toast.success('Document saved');
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      setShowForm(false);
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Failed to save document')),
  });

  const deleteMut = useMutation({
    mutationFn: deleteDocument,
    onSuccess: () => {
      toast.success('Document deleted');
      setViewDoc(null);
      queryClient.invalidateQueries({ queryKey: ['documents'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Failed to delete document')),
  });

  const documents = data?.data ?? [];
  const pagination = data?.pagination;
  const submitting = uploadMut.isPending || linkMut.isPending;

  function handleDelete(doc: DocumentItem) {
    if (!confirm(`Delete "${doc.title}"?`)) return;
    deleteMut.mutate(doc.id);
  }

  return (
    <div className="max-w-7xl space-y-6">
      <PageHeader
        title="Documents"
        description="Upload files to the server or link external documents. Control who can view each file."
        badge={
          pagination ? (
            <span className="rounded-full bg-[var(--accent-400)]/10 px-2.5 py-0.5 text-xs font-semibold text-[var(--accent-500)]">
              {pagination.totalItems}
            </span>
          ) : undefined
        }
        actions={
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)] transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add document
          </button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        {CATEGORY_TABS.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              setCategory(cat);
              setPage(1);
            }}
            className={cn(
              'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
              category === cat
                ? 'bg-[var(--accent-400)] text-white'
                : 'border border-[var(--border)] text-slate-500 hover:bg-slate-50 dark:hover:bg-white/5',
            )}
          >
            {cat === 'ALL' ? 'All' : cat.charAt(0) + cat.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search documents…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className="w-full rounded-lg border border-[var(--border)] bg-transparent py-2 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
        />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : documents.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-8 w-8 text-slate-400" />}
          title="No documents found"
          description={search || category !== 'ALL' ? 'Try adjusting your filters.' : 'Add your first document.'}
          action={
            !search && category === 'ALL' ? (
              <button
                type="button"
                onClick={() => setShowForm(true)}
                className="rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)]"
              >
                Add document
              </button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {documents.map((doc) => {
              const fileInfo = getFileIcon(doc.mimeType);
              const Icon = fileInfo.icon;
              const uploader =
                doc.uploadedBy?.member
                  ? `${doc.uploadedBy.member.firstName} ${doc.uploadedBy.member.lastName}`
                  : null;

              return (
                <div
                  key={doc.id}
                  className="group rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 flex flex-col hover:border-[var(--accent-400)]/40 hover:shadow-md transition-all"
                >
                  <div className="flex items-start gap-3 mb-3">
                    <div className={cn('rounded-xl p-2.5 shrink-0', fileInfo.color)}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-sm leading-snug line-clamp-2" title={doc.title}>
                        {doc.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        <StatusBadge status={doc.category} />
                        <span className="rounded-md bg-violet-50 dark:bg-violet-950/40 px-1.5 py-0.5 text-[10px] font-medium text-violet-700 dark:text-violet-300">
                          {visibilityShort(doc.visibleToRoles ?? [])}
                        </span>
                      </div>
                    </div>
                  </div>

                  {doc.description && (
                    <p className="text-xs text-slate-500 line-clamp-2 mb-3">{doc.description}</p>
                  )}

                  {doc.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-3">
                      {doc.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-0.5 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                        >
                          <Tag className="h-2.5 w-2.5" />
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-auto pt-3 border-t border-[var(--border)] space-y-2">
                    <div className="text-xs text-slate-500">
                      {formatFileSize(doc.fileSize)}
                      {uploader && ` · ${uploader}`}
                      <span className="block">{formatRelative(doc.createdAt)}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setViewDoc(doc)}
                        className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-[var(--border)] py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-white/5"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </button>
                      <a
                        href={resolveDocumentFileUrl(doc.fileUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-[var(--border)] p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                        title="Download"
                      >
                        <FileText className="h-4 w-4" />
                      </a>
                      {doc.canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDelete(doc)}
                          disabled={deleteMut.isPending}
                          className="rounded-lg border border-[var(--border)] p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-50"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500">
                Page {pagination.page} of {pagination.totalPages} ({pagination.totalItems} total)
              </span>
              <div className="flex gap-1">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                  className={cn(
                    'rounded px-3 py-1 text-xs border border-[var(--border)]',
                    page <= 1 ? 'opacity-40' : 'hover:bg-slate-100 dark:hover:bg-white/5',
                  )}
                >
                  Prev
                </button>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage(page + 1)}
                  className={cn(
                    'rounded px-3 py-1 text-xs border border-[var(--border)]',
                    page >= pagination.totalPages ? 'opacity-40' : 'hover:bg-slate-100 dark:hover:bg-white/5',
                  )}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      <UploadDocumentModal
        open={showForm}
        submitting={submitting}
        onClose={() => setShowForm(false)}
        onSubmitFile={(fd) => uploadMut.mutate(fd)}
        onSubmitLink={(body) => linkMut.mutate(body)}
      />

      <DocumentDetailDrawer
        doc={viewDoc}
        onClose={() => setViewDoc(null)}
        onDelete={viewDoc?.canDelete ? () => handleDelete(viewDoc) : undefined}
        deleting={deleteMut.isPending}
      />
    </div>
  );
}
