import type { ApiResponse } from '@vox/shared';
import { api } from './api';

export type Notification = {
  id: string;
  userId: string;
  type: 'CONTRIBUTION' | 'EVENT' | 'ANNOUNCEMENT' | 'SYSTEM';
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
};

export type NotificationListParams = {
  page?: number;
  pageSize?: number;
  type?: string;
  unreadOnly?: boolean;
};

export type BroadcastBody = {
  title: string;
  message: string;
  targetRole?: string;
};

export async function listNotifications(params: NotificationListParams) {
  const { data } = await api.get<
    ApiResponse<Notification[]> & { pagination?: { page: number; pageSize: number; totalItems: number; totalPages: number } }
  >('/notifications', { params });
  return data;
}

export async function markRead(id: string) {
  const { data } = await api.patch<ApiResponse<Notification>>(`/notifications/${id}/read`);
  return data;
}

export async function markAllRead() {
  const { data } = await api.patch<ApiResponse<{ count: number }>>('/notifications/read-all');
  return data;
}

export async function deleteNotification(id: string) {
  const { data } = await api.delete<ApiResponse<unknown>>(`/notifications/${id}`);
  return data;
}

export async function broadcast(body: BroadcastBody) {
  const { data } = await api.post<ApiResponse<{ count: number }>>('/notifications/broadcast', body);
  return data;
}
