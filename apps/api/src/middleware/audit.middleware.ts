import type { NextFunction, Request, Response } from 'express';
import { prisma } from '../config/database.js';
import type { AuthedRequest } from './auth.middleware.js';

type AuditInput = {
  action: string;
  entity: string;
  entityId?: string;
  oldValues?: unknown;
  newValues?: unknown;
};

export function audit(input: AuditInput) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    const user = (req as AuthedRequest).user;
    if (!user) return next();

    await prisma.auditLog
      .create({
        data: {
          userId: user.id,
          action: input.action,
          entity: input.entity,
          entityId: input.entityId ?? null,
          oldValues: (input.oldValues ?? null) as never,
          newValues: (input.newValues ?? null) as never,
          ipAddress: req.ip ?? null,
          userAgent: (req.headers['user-agent'] ?? null) as string | null,
        },
      })
      .catch(() => undefined);

    next();
  };
}

