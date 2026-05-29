import type { AxiosError } from 'axios';

type ApiErrorBody = {
  message?: string;
  data?: { issues?: Array<{ path: string; message: string }> };
};

export function getApiErrorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const ax = err as AxiosError<ApiErrorBody>;
    const issues = ax.response?.data?.data?.issues;
    if (issues?.length) {
      return issues.map((i) => `${i.path}: ${i.message}`).join('; ');
    }
    const msg = ax.response?.data?.message;
    if (typeof msg === 'string' && msg.length > 0) return msg;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}
