/** Build a full URL for files stored on the API server under /uploads. */
export function resolveUploadUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path;
  }
  const apiBase =
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/v1\/?$/, '') ?? 'http://localhost:5000';
  return `${apiBase}${path.startsWith('/') ? path : `/${path}`}`;
}
