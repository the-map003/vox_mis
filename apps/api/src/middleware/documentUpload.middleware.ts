import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { ensureUploadDirs, DOCUMENTS_DIR } from '../config/uploads.js';
import { extensionFromDocumentMime } from '../utils/documentStorage.js';

ensureUploadDirs();

const ALLOWED_MIMES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword',
  'text/csv',
  'text/plain',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/octet-stream',
]);

const MAX_BYTES = 25 * 1024 * 1024;

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, DOCUMENTS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = extensionFromDocumentMime(file.mimetype, file.originalname);
    cb(null, `${randomUUID()}${ext}`);
  },
});

export const documentUpload = multer({
  storage,
  limits: { fileSize: MAX_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIMES.has(file.mimetype)) {
      cb(new Error('File type not allowed. Use PDF, Word, Excel, CSV, or images.'));
      return;
    }
    cb(null, true);
  },
});

export function handleDocumentUploadError(err: unknown, _req: Request, res: Response, next: NextFunction) {
  if (!err) return next();
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE' ? 'Document must be 25 MB or smaller' : err.message;
    return res.status(400).json({ success: false, data: null, message });
  }
  if (err instanceof Error) {
    return res.status(400).json({ success: false, data: null, message: err.message });
  }
  return res.status(400).json({ success: false, data: null, message: 'Upload failed' });
}
