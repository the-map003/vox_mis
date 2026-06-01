import type { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { ok } from '../utils/apiResponse.js';
import { AuthService } from '../services/auth.service.js';
import type { AuthedRequest } from '../middleware/auth.middleware.js';

const service = new AuthService();

function mustGetEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is not set`);
  return v;
}

export class AuthController {
  async login(req: Request, res: Response) {
    const raw = req.body as { email?: string; password?: string; body?: { email?: string; password?: string } };
    const nested = raw.body;
    const email = nested?.email ?? raw.email;
    const password = nested?.password ?? raw.password;
    if (!email || !password) {
      return res.status(400).json({ success: false, data: null, message: 'Email and password are required' });
    }
    const result = await service.login(email, password);
    if (!result) return res.status(401).json({ success: false, data: null, message: 'Invalid credentials' });

    res.cookie('refreshToken', result.refreshToken, service.refreshCookieOptions());

    return res.json(
      ok(
        {
          accessToken: result.accessToken,
          user: result.user,
        },
        'Logged in',
      ),
    );
  }

  async refresh(req: Request, res: Response) {
    const token = req.cookies?.refreshToken as string | undefined;
    if (!token) return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });

    let payload: unknown;
    try {
      payload = jwt.verify(token, mustGetEnv('JWT_REFRESH_SECRET'));
    } catch {
      return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });
    }

    if (typeof payload !== 'object' || payload === null) {
      return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });
    }
    const maybe = payload as { id?: string };
    if (!maybe.id) return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });

    const result = await service.refresh(maybe.id, token);
    if (!result) return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });

    res.cookie('refreshToken', result.refreshToken, service.refreshCookieOptions());
    return res.json(
      ok(
        {
          accessToken: result.accessToken,
          user: result.user,
        },
        'Refreshed',
      ),
    );
  }

  async logout(req: AuthedRequest, res: Response) {
    await service.logout(req.user.id);
    res.clearCookie('refreshToken', { path: '/api/v1/auth/refresh' });
    return res.json(ok({}, 'Logged out'));
  }

  async me(req: AuthedRequest, res: Response) {
    const user = await service.getMe(req.user.id);
    return res.json(ok(user, 'Me'));
  }

  async updateProfile(req: AuthedRequest, res: Response) {
    const body = req.body as {
      email?: string;
      firstName?: string;
      lastName?: string;
      phone?: string | null;
      whatsappNumber?: string | null;
    };
    const user = await service.updateProfile(req.user.id, body);
    if (!user) {
      return res.status(409).json({ success: false, data: null, message: 'Email is already in use' });
    }
    return res.json(ok(user, 'Profile updated'));
  }

  async changePassword(req: AuthedRequest, res: Response) {
    const { currentPassword, newPassword } = req.body as { currentPassword: string; newPassword: string };
    const result = await service.changePassword(req.user.id, currentPassword, newPassword);
    if (!result.ok) {
      return res.status(400).json({ success: false, data: null, message: 'Invalid current password' });
    }
    return res.json(ok({}, 'Password changed'));
  }

  async forgotPassword(req: Request, res: Response) {
    const { email } = req.body as { email: string };
    const token = await service.createPasswordResetToken(email);
    // Always return OK to avoid account enumeration.
    return res.json(ok({ requested: true, token: token?.token ?? null }, 'If the account exists, an email will be sent'));
  }

  async resetPassword(req: Request, res: Response) {
    const { token, newPassword } = req.body as { token: string; newPassword: string };
    const okReset = await service.resetPassword(token, newPassword);
    if (!okReset) return res.status(400).json({ success: false, data: null, message: 'Invalid or expired token' });
    return res.json(ok({}, 'Password reset'));
  }
}

