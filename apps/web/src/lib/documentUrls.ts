const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000/api/v1').replace(
  /\/api\/v1\/?$/,
  '',
);

/** Resolve stored path or external URL for download/view links. */
export function resolveDocumentFileUrl(fileUrl: string): string {
  if (fileUrl.startsWith('http://') || fileUrl.startsWith('https://')) return fileUrl;
  if (fileUrl.startsWith('/')) return `${API_ORIGIN}${fileUrl}`;
  return fileUrl;
}
