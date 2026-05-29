import type { ApiResponse } from '@vox/shared';
import { api } from './api';

export type DocumentUploader = {
  id: string;
  email: string;
  role: string;
  member: { firstName: string; lastName: string } | null;
};

export type DocumentItem = {
  id: string;
  title: string;
  description: string | null;
  category: string;
  fileUrl: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  uploadedById: string;
  isPublic: boolean;
  visibleToRoles: string[];
  tags: string[];
  createdAt: string;
  updatedAt: string;
  canDelete?: boolean;
  uploadedBy?: DocumentUploader;
};

export type DocumentListParams = {
  page?: number;
  pageSize?: number;
  category?: string;
  search?: string;
  tags?: string;
};

export async function listDocuments(params: DocumentListParams) {
  const { data } = await api.get<ApiResponse<DocumentItem[]>>('/documents', { params });
  return data;
}

export async function getDocument(id: string) {
  const { data } = await api.get<ApiResponse<DocumentItem>>(`/documents/${id}`);
  return data;
}

export async function uploadDocumentFile(formData: FormData) {
  const { data } = await api.post<ApiResponse<DocumentItem>>('/documents', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function createDocumentLink(body: Record<string, unknown>) {
  const { data } = await api.post<ApiResponse<DocumentItem>>('/documents', body);
  return data;
}

export async function deleteDocument(id: string) {
  const { data } = await api.delete<ApiResponse<unknown>>(`/documents/${id}`);
  return data;
}
