import type { ApiResponse } from '@vox/shared';
import { api } from './api';

export type OrgSettings = {
  id: string;
  choirName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  currency: string;
  dateFormat: string;
  timezone: string;
};

export type UserItem = {
  id: string;
  email: string;
  role: string;
  isActive: boolean;
  lastLoginAt: string | null;
  member?: { firstName: string; lastName: string; photoUrl?: string | null } | null;
  createdAt: string;
};

export type AuditLog = {
  id: string;
  userId: string;
  user?: { email: string; member?: { firstName: string; lastName: string } | null };
  action: string;
  entity: string;
  entityId: string;
  changes?: Record<string, unknown>;
  createdAt: string;
};

export type AuditLogParams = {
  page?: number;
  pageSize?: number;
  userId?: string;
  entity?: string;
  startDate?: string;
  endDate?: string;
};

export async function getOrgSettings() {
  const { data } = await api.get<ApiResponse<OrgSettings>>('/settings/organization');
  return data;
}

export async function updateOrgSettings(body: Partial<OrgSettings>) {
  const { data } = await api.put<ApiResponse<OrgSettings>>('/settings/organization', body);
  return data;
}

export async function listUsers() {
  const { data } = await api.get<ApiResponse<UserItem[]>>('/settings/users');
  return data;
}

export async function inviteUser(body: { email: string; role: string }) {
  const { data } = await api.post<ApiResponse<UserItem>>('/settings/users/invite', body);
  return data;
}

export async function changeUserRole(id: string, role: string) {
  const { data } = await api.patch<ApiResponse<UserItem>>(`/settings/users/${id}/role`, { role });
  return data;
}

export async function deactivateUser(id: string) {
  const { data } = await api.patch<ApiResponse<UserItem>>(`/settings/users/${id}/deactivate`);
  return data;
}

export async function listAuditLogs(params: AuditLogParams) {
  const { data } = await api.get<
    ApiResponse<AuditLog[]> & { pagination?: { page: number; pageSize: number; totalItems: number; totalPages: number } }
  >('/settings/audit-logs', { params });
  return data;
}
