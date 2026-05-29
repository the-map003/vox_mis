import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { SystemRole, type JwtUser } from '@vox/shared';

export type AuthedRequest = Request & { user: JwtUser };

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not set');
  return secret;
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.header('authorization');
  const token = header?.startsWith('Bearer ') ? header.slice('Bearer '.length) : undefined;

  if (!token) {
    return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });
  }

  try {
    const payload = jwt.verify(token, getJwtSecret());
    if (typeof payload !== 'object' || payload === null) {
      return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });
    }
    const maybe = payload as Partial<JwtUser>;
    if (!maybe.id || !maybe.email || !maybe.role) {
      return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });
    }
    (req as AuthedRequest).user = { id: maybe.id, email: maybe.email, role: maybe.role };
    return next();
  } catch {
    return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });
  }
}

function normalizeRole(role: string): SystemRole {
  return role.trim().toUpperCase().replace(/\s+/g, '_') as SystemRole;
}

export function requireRole(...roles: SystemRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as AuthedRequest).user;
    if (!user) return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });

    const userRole = normalizeRole(String(user.role));
    if (userRole === SystemRole.SUPER_ADMIN) return next();

    const allowed = new Set(roles.map((r) => normalizeRole(String(r))));
    if (!allowed.has(userRole)) {
      return res.status(403).json({ success: false, data: null, message: 'Forbidden' });
    }
    next();
  };
}

