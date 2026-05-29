'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, Users, X } from 'lucide-react';
import { listDepartments } from '@/services/members.service';
import { api } from '@/services/api';
import type { ApiResponse } from '@vox/shared';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { EmptyState } from '@/components/shared/EmptyState';
import { CardSkeleton } from '@/components/shared/LoadingSkeleton';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

type Department = {
  id: string;
  name: string;
  description: string | null;
  leaderId: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: { members: number };
};

async function createDepartment(body: { name: string; description?: string }) {
  const { data } = await api.post<ApiResponse<Department>>('/departments', body);
  return data;
}

async function updateDepartment(id: string, body: Record<string, unknown>) {
  const { data } = await api.put<ApiResponse<Department>>(`/departments/${id}`, body);
  return data;
}

async function deleteDepartment(id: string) {
  const { data } = await api.delete<ApiResponse<unknown>>(`/departments/${id}`);
  return data;
}

export default function DepartmentsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['departments'],
    queryFn: listDepartments,
  });

  const deleteMut = useMutation({
    mutationFn: deleteDepartment,
    onSuccess: () => {
      toast.success('Department deleted');
      queryClient.invalidateQueries({ queryKey: ['departments'] });
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Failed to delete department';
      toast.error(msg);
    },
  });

  const departments = (data?.data ?? []) as Department[];

  function handleEdit(dept: Department) {
    setEditingDept(dept);
    setShowForm(true);
  }

  function handleClose() {
    setShowForm(false);
    setEditingDept(null);
  }

  return (
    <div className="max-w-7xl space-y-6">
      <PageHeader
        title="Departments"
        description="Manage choir departments and sections."
        badge={
          <span className="rounded-full bg-[var(--accent-400)]/10 px-2.5 py-0.5 text-xs font-semibold text-[var(--accent-500)]">
            {departments.length}
          </span>
        }
        actions={
          <button
            onClick={() => { setEditingDept(null); setShowForm(true); }}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)] transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Department
          </button>
        }
      />

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : departments.length === 0 ? (
        <EmptyState
          title="No departments yet"
          description="Create departments to organize your choir members."
          action={
            <button
              onClick={() => setShowForm(true)}
              className="rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)]"
            >
              Add Department
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {departments.map((dept) => (
            <div key={dept.id} className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 flex flex-col">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-base">{dept.name}</h3>
                  {dept.description && (
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{dept.description}</p>
                  )}
                </div>
                <StatusBadge status={dept.isActive ? 'ACTIVE' : 'INACTIVE'} />
              </div>

              <div className="flex items-center gap-2 mt-auto pt-3 border-t border-[var(--border)]">
                <div className="flex items-center gap-1.5 text-sm text-slate-500">
                  <Users className="h-4 w-4" />
                  <span>{dept._count?.members ?? 0} members</span>
                </div>
                <div className="ml-auto flex items-center gap-1">
                  <button
                    onClick={() => handleEdit(dept)}
                    className="rounded p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-white/5"
                    title="Edit"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => {
                      if (confirm('Delete this department?')) deleteMut.mutate(dept.id);
                    }}
                    className="rounded p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <DepartmentFormPanel
          department={editingDept}
          onClose={handleClose}
        />
      )}
    </div>
  );
}

function DepartmentFormPanel({ department, onClose }: { department: Department | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const isEdit = !!department;
  const [form, setForm] = useState({
    name: department?.name ?? '',
    description: department?.description ?? '',
    isActive: department?.isActive ?? true,
  });

  const createMut = useMutation({
    mutationFn: (body: { name: string; description?: string }) => createDepartment(body),
    onSuccess: () => {
      toast.success('Department created');
      queryClient.invalidateQueries({ queryKey: ['departments'] });
      onClose();
    },
    onError: () => toast.error('Failed to create department'),
  });

  const updateMut = useMutation({
    mutationFn: (body: Record<string, unknown>) => updateDepartment(department!.id, body),
    onSuccess: () => {
      toast.success('Department updated');
      queryClient.invalidateQueries({ queryKey: ['departments'] });
      onClose();
    },
    onError: () => toast.error('Failed to update department'),
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const body: Record<string, unknown> = { name: form.name };
    if (form.description) body.description = form.description;
    if (isEdit) {
      body.isActive = form.isActive;
      updateMut.mutate(body);
    } else {
      createMut.mutate({ name: form.name, description: form.description || undefined });
    }
  }

  const isPending = createMut.isPending || updateMut.isPending;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-xl">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold">{isEdit ? 'Edit Department' : 'Add Department'}</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-white/5">
            <X className="h-5 w-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3}
              className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40 resize-none"
            />
          </div>
          {isEdit && (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-[var(--accent-400)] focus:ring-[var(--accent-400)]"
              />
              Active
            </label>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-medium hover:bg-slate-50 dark:hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)] disabled:opacity-50"
            >
              {isPending ? 'Saving…' : isEdit ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
