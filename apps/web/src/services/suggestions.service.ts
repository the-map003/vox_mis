import type { ApiResponse, ChoirSuggestion } from '@vox/shared';
import { api } from './api';

export async function listSuggestions(page = 1, pageSize = 50) {
  const res = await api.get<ApiResponse<ChoirSuggestion[]>>('/suggestions', {
    params: { page, pageSize },
  });
  return res.data;
}

export async function submitSuggestion(type: 'SUGGESTION' | 'RULE', content: string) {
  const res = await api.post<ApiResponse<ChoirSuggestion>>('/suggestions', { type, content });
  return res.data;
}
