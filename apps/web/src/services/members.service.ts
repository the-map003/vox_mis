import type { ApiResponse } from '@vox/shared';
import { api } from './api';

export type MemberListItem = {
  id: string;
  memberNumber: string;
  firstName: string;
  lastName: string;
  middleName?: string | null;
  phone: string | null;
  status: string;
  voicePart: string | null;
  joinDate: string;
  photoUrl?: string | null;
  department: { id: string; name: string } | null;
};

export type MemberDetail = {
  member: {
    id: string;
    userId: string;
    memberNumber: string;
    firstName: string;
    lastName: string;
    middleName?: string | null;
    gender?: string | null;
    dateOfBirth?: string | null;
    phone?: string | null;
    whatsappNumber?: string | null;
    alternatePhone?: string | null;
    email?: string | null;
    address?: string | null;
    city?: string | null;
    country: string;
    occupation?: string | null;
    skills: string[];
    photoUrl?: string | null;
    qrCodeUrl?: string | null;
    voicePart?: string | null;
    departmentId?: string | null;
    department?: { id: string; name: string } | null;
    joinDate: string;
    status: string;
    isBaptized: boolean;
    isConfirmed: boolean;
    emergencyContactName?: string | null;
    emergencyContactPhone?: string | null;
    notes?: string | null;
    createdAt: string;
    updatedAt: string;
    user?: { id: string; email: string; role: string; isActive: boolean };
  };
  summary: {
    contributionsPaidTotal: string | number | null;
    attendanceRate: number;
  };
};

export type MemberListParams = {
  page?: number;
  pageSize?: number;
  q?: string;
  status?: string;
  voicePart?: string;
  departmentId?: string;
  year?: number;
};

export async function listMembers(params: MemberListParams) {
  const { data } = await api.get<ApiResponse<MemberListItem[]> & { pagination?: { page: number; pageSize: number; totalItems: number; totalPages: number } }>('/members', { params });
  return data;
}

export async function getMember(id: string) {
  const { data } = await api.get<ApiResponse<MemberDetail>>(`/members/${id}`);
  return data;
}

export async function createMember(body: Record<string, unknown>) {
  const { data } = await api.post<ApiResponse<{ user: unknown; member: { id: string } }>>('/members', body);
  return data;
}

export async function updateMember(id: string, body: Record<string, unknown>) {
  const { data } = await api.put<ApiResponse<unknown>>(`/members/${id}`, body);
  if (!data.success) throw new Error(data.message || 'Failed to update member');
  return data;
}

export async function setMemberStatus(id: string, status: string) {
  const { data } = await api.patch<ApiResponse<unknown>>(`/members/${id}/status`, { status });
  return data;
}

export async function deleteMember(id: string) {
  const { data } = await api.delete<ApiResponse<unknown>>(`/members/${id}`);
  if (!data.success) throw new Error(data.message || 'Failed to archive member');
  return data;
}

export async function bulkDeleteMembers(ids: string[]) {
  const { data } = await api.delete<ApiResponse<{ count: number; requested?: number }>>('/members/bulk', {
    data: { ids },
  });
  if (!data.success) throw new Error(data.message || 'Failed to archive selected members');
  return data;
}

export async function uploadMemberPhoto(id: string, file: File) {
  const form = new FormData();
  form.append('photo', file);
  const { data } = await api.post<ApiResponse<{ photoUrl: string | null }>>(`/members/${id}/photo`, form);
  if (!data.success) throw new Error(data.message || 'Failed to upload photo');
  return data;
}

export async function deleteMemberPhoto(id: string) {
  const { data } = await api.delete<ApiResponse<unknown>>(`/members/${id}/photo`);
  if (!data.success) throw new Error(data.message || 'Failed to remove photo');
  return data;
}

export async function permanentDeleteMember(id: string) {
  const { data } = await api.delete<ApiResponse<{ id: string }>>(`/members/${id}/permanent`);
  if (!data.success) throw new Error(data.message || 'Failed to permanently delete member');
  return data;
}

export async function bulkPermanentDeleteMembers(ids: string[]) {
  const { data } = await api.delete<ApiResponse<{ count: number; requested?: number }>>(
    '/members/bulk/permanent',
    { data: { ids } },
  );
  if (!data.success) throw new Error(data.message || 'Failed to permanently delete selected members');
  return data;
}

export async function getMemberContributions(id: string) {
  const { data } = await api.get<ApiResponse<unknown[]>>(`/members/${id}/contributions`);
  return data;
}

export async function getMemberAttendance(id: string) {
  const { data } = await api.get<ApiResponse<unknown[]>>(`/members/${id}/attendance`);
  return data;
}

export async function listDepartments() {
  const { data } = await api.get<ApiResponse<Array<{ id: string; name: string; description?: string; isActive: boolean; _count?: { members: number } }>>>('/departments');
  return data;
}
