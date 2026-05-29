import type { ApiResponse } from '@vox/shared';

export function ok<T>(data: T, message = 'OK'): ApiResponse<T> {
  return { success: true, data, message };
}

