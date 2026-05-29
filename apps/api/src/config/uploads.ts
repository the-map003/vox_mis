import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** Absolute path to `apps/api/uploads` */
export const UPLOADS_ROOT = path.resolve(__dirname, '../../uploads');

export const MEMBER_PHOTOS_DIR = path.join(UPLOADS_ROOT, 'members');
export const DOCUMENTS_DIR = path.join(UPLOADS_ROOT, 'documents');

/** URL path prefix (served by Express static). */
export const MEMBER_PHOTOS_URL_PREFIX = '/uploads/members';
export const DOCUMENTS_URL_PREFIX = '/uploads/documents';

export function ensureUploadDirs() {
  fs.mkdirSync(MEMBER_PHOTOS_DIR, { recursive: true });
  fs.mkdirSync(DOCUMENTS_DIR, { recursive: true });
}
