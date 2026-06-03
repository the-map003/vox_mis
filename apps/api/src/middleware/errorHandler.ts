import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { logger } from '../utils/logger.js';

type PrismaInitError = {
  name: string;
  message?: string;
  clientVersion?: string;
};

type PrismaKnownError = {
  name: string;
  code?: string;
  message?: string;
};

type ApiErrorShape = {
  success: false;
  message: string;
  data: null;
};

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  void _next;
  const base: ApiErrorShape = { success: false, message: 'Internal Server Error', data: null };

  if (err instanceof ZodError) {
    return res.status(400).json({
      ...base,
      message: 'Validation error',
      data: {
        issues: err.issues.map((i) => ({
          path: i.path.join('.'),
          message: i.message,
          code: i.code,
        })),
      },
    });
  }

  if (typeof err === 'object' && err !== null && (err as PrismaInitError).name === 'PrismaClientInitializationError') {
    logger.error('Database not reachable', { err, method: req.method, path: req.path });
    return res.status(503).json({
      success: false,
      data: null,
      message:
        'Database unavailable. Ensure PostgreSQL is running and DATABASE_URL is correct, then restart the API server.',
    });
  }

  if (typeof err === 'object' && err !== null && (err as PrismaKnownError).name === 'PrismaClientKnownRequestError') {
    const code = (err as PrismaKnownError).code;
    logger.error('Database query failed', { err, code, method: req.method, path: req.path });
    if (code === 'P2021') {
      return res.status(503).json({
        success: false,
        data: null,
        message: 'Database schema is out of date. Run `pnpm db:migrate:prod` and `pnpm db:seed` on the server.',
      });
    }
  }

  const message = err instanceof Error ? err.message : String(err);
  logger.error('Unhandled error', {
    err,
    message,
    method: req.method,
    path: req.path,
  });

  return res.status(500).json(base);
}

