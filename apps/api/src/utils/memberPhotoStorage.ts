import fs from 'node:fs/promises';
import path from 'node:path';
import { MEMBER_PHOTOS_DIR, MEMBER_PHOTOS_URL_PREFIX } from '../config/uploads.js';

const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);

export function extensionFromMime(mime: string): string {
  switch (mime) {
    case 'image/jpeg':
      return '.jpg';
    case 'image/png':
      return '.png';
    case 'image/webp':
      return '.webp';
    case 'image/gif':
      return '.gif';
    default:
      return '.jpg';
  }
}

export function memberPhotoDiskPath(memberId: string, ext: string): string {
  const safeExt = ALLOWED_EXT.has(ext.toLowerCase()) ? ext.toLowerCase() : '.jpg';
  return path.join(MEMBER_PHOTOS_DIR, `${memberId}${safeExt}`);
}

export function memberPhotoPublicUrl(memberId: string, ext: string): string {
  const safeExt = ALLOWED_EXT.has(ext.toLowerCase()) ? ext.toLowerCase() : '.jpg';
  return `${MEMBER_PHOTOS_URL_PREFIX}/${memberId}${safeExt}`;
}

/** Remove any on-disk photo files for this member (any extension). */
export async function deleteMemberPhotoFiles(memberId: string) {
  for (const ext of ALLOWED_EXT) {
    const filePath = path.join(MEMBER_PHOTOS_DIR, `${memberId}${ext}`);
    try {
      await fs.unlink(filePath);
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
    }
  }
}

export async function deleteMemberPhotoByUrl(photoUrl: string | null | undefined) {
  if (!photoUrl || !photoUrl.startsWith(MEMBER_PHOTOS_URL_PREFIX)) return;
  const filename = path.basename(photoUrl);
  const memberId = filename.replace(/\.[^.]+$/, '');
  if (memberId) await deleteMemberPhotoFiles(memberId);
}
