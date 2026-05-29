import fs from 'node:fs/promises';
import path from 'node:path';
import { DOCUMENTS_DIR, DOCUMENTS_URL_PREFIX } from '../config/uploads.js';

const MIME_EXT: Record<string, string> = {
  'application/pdf': '.pdf',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
  'application/vnd.ms-excel': '.xls',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'application/msword': '.doc',
  'text/csv': '.csv',
  'text/plain': '.txt',
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

export function extensionFromDocumentMime(mime: string, originalName?: string): string {
  if (MIME_EXT[mime]) return MIME_EXT[mime];
  if (originalName) {
    const ext = path.extname(originalName).toLowerCase();
    if (ext) return ext;
  }
  return '.bin';
}

export function documentDiskPath(storedName: string): string {
  return path.join(DOCUMENTS_DIR, storedName);
}

export function documentPublicUrl(storedName: string): string {
  return `${DOCUMENTS_URL_PREFIX}/${storedName}`;
}

export function isLocalDocumentUrl(fileUrl: string): boolean {
  return fileUrl.startsWith(DOCUMENTS_URL_PREFIX + '/');
}

export async function deleteDocumentFileByUrl(fileUrl: string) {
  if (!isLocalDocumentUrl(fileUrl)) return;
  const name = path.basename(fileUrl);
  try {
    await fs.unlink(documentDiskPath(name));
  } catch {
    /* file may already be gone */
  }
}
