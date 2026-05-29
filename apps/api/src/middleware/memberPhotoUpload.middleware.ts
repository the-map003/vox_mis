import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { extensionFromMime } from '../utils/memberPhotoStorage.js';
import { ensureUploadDirs, MEMBER_PHOTOS_DIR } from '../config/uploads.js';

ensureUploadDirs();

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MAX_BYTES = 5 * 1024 * 1024;

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, MEMBER_PHOTOS_DIR);
  },
  filename: (req, file, cb) => {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) {
      cb(new Error('Missing member id'), '');
      return;
    }
    const ext = extensionFromMime(file.mimetype);
    cb(null, `${id}${ext}`);
  },
});

export const memberPhotoUpload = multer({
  storage,
  limits: { fileSize: MAX_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIMES.has(file.mimetype)) {
      cb(new Error('Only JPEG, PNG, WebP, or GIF images are allowed'));
      return;
    }
    cb(null, true);
  },
});

export function handleMemberPhotoUploadError(err: unknown, _req: Request, res: Response, next: NextFunction) {
  if (!err) return next();
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE' ? 'Photo must be 5 MB or smaller' : err.message;
    return res.status(400).json({ success: false, data: null, message });
  }
  if (err instanceof Error) {
    return res.status(400).json({ success: false, data: null, message: err.message });
  }
  return res.status(400).json({ success: false, data: null, message: 'Upload failed' });
}
