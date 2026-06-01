import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import type { SignOptions } from 'jsonwebtoken';
import { prisma } from '../config/database.js';
import { SystemRole, type JwtUser } from '@vox/shared';

function mustGetEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is not set`);
  return v;
}

function parseExpirySeconds(expiresIn: string): number {
  // Supports: 15m, 7d, 3600s
  const m = expiresIn.match(/^(\d+)([smhd])$/);
  if (!m) throw new Error('Invalid JWT_EXPIRES_IN format');
  const n = Number(m[1]);
  const unit = m[2];
  const mult = unit === 's' ? 1 : unit === 'm' ? 60 : unit === 'h' ? 3600 : 86400;
  return n * mult;
}

export class AuthService {
  async login(email: string, password: string) {
    if (typeof email !== 'string' || typeof password !== 'string') return null;
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) return null;

    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (!user || !user.isActive) return null;

    let ok = false;
    try {
      ok = await bcrypt.compare(password, user.passwordHash);
    } catch {
      return null;
    }
    if (!ok) return null;

    const jwtUser: JwtUser = { id: user.id, email: user.email, role: user.role as SystemRole };
    const accessToken = this.signAccess(jwtUser);
    const refreshToken = this.signRefresh(jwtUser);

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken, lastLoginAt: new Date() },
    });

    return { accessToken, refreshToken, user: jwtUser };
  }

  async refresh(userId: string, refreshToken: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.isActive) return null;
    if (!user.refreshToken || user.refreshToken !== refreshToken) return null;

    const jwtUser: JwtUser = { id: user.id, email: user.email, role: user.role as SystemRole };

    // rotate refresh token
    const nextRefresh = this.signRefresh(jwtUser);
    const accessToken = this.signAccess(jwtUser);

    await prisma.user.update({ where: { id: user.id }, data: { refreshToken: nextRefresh } });

    return { accessToken, refreshToken: nextRefresh, user: jwtUser };
  }

  async logout(userId: string) {
    await prisma.user.update({
      where: { id: userId },
      data: { refreshToken: null },
    });
  }

  async getMe(userId: string) {
    return prisma.user.findUnique({
      where: { id: userId },
      include: { member: true },
    });
  }

  async updateProfile(
    userId: string,
    data: {
      email?: string;
      firstName?: string;
      lastName?: string;
      phone?: string | null;
      whatsappNumber?: string | null;
    },
  ) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { member: true },
    });
    if (!user) return null;

    return prisma.$transaction(async (tx) => {
      if (data.email && data.email !== user.email) {
        const existing = await tx.user.findUnique({ where: { email: data.email } });
        if (existing && existing.id !== userId) return null;
        await tx.user.update({ where: { id: userId }, data: { email: data.email } });
      }

      if (user.member) {
        const memberUpdate: Record<string, unknown> = {};
        if (data.firstName !== undefined) memberUpdate.firstName = data.firstName;
        if (data.lastName !== undefined) memberUpdate.lastName = data.lastName;
        if (data.phone !== undefined) memberUpdate.phone = data.phone;
        if (data.whatsappNumber !== undefined) memberUpdate.whatsappNumber = data.whatsappNumber;
        if (Object.keys(memberUpdate).length > 0) {
          await tx.member.update({ where: { id: user.member.id }, data: memberUpdate });
        }
      }

      return tx.user.findUnique({
        where: { id: userId },
        include: { member: true },
      });
    });
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return { ok: false as const, reason: 'NOT_FOUND' as const };
    const matches = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!matches) return { ok: false as const, reason: 'BAD_PASSWORD' as const };

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({ where: { id: userId }, data: { passwordHash } });
    return { ok: true as const };
  }

  async createPasswordResetToken(email: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.isActive) return null;

    const token = crypto.randomBytes(24).toString('hex');
    const expiry = new Date(Date.now() + 60 * 60 * 1000);

    await prisma.user.update({
      where: { id: user.id },
      data: { passwordResetToken: token, passwordResetExpiry: expiry },
    });

    return { token, userId: user.id, email: user.email };
  }

  async resetPassword(token: string, newPassword: string) {
    const user = await prisma.user.findFirst({
      where: {
        passwordResetToken: token,
        passwordResetExpiry: { gt: new Date() },
        isActive: true,
      },
    });
    if (!user) return false;

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        passwordResetToken: null,
        passwordResetExpiry: null,
        refreshToken: null,
      },
    });
    return true;
  }

  private signAccess(user: JwtUser) {
    const secret = mustGetEnv('JWT_SECRET');
    const expiresIn = mustGetEnv('JWT_EXPIRES_IN');
    const exp = expiresIn as unknown as Exclude<SignOptions['expiresIn'], undefined>;
    return jwt.sign(user, secret, { expiresIn: exp });
  }

  private signRefresh(user: JwtUser) {
    const secret = mustGetEnv('JWT_REFRESH_SECRET');
    const expiresIn = mustGetEnv('JWT_REFRESH_EXPIRES_IN');
    // ensure token iat changes even if called quickly
    const jti = crypto.randomBytes(8).toString('hex');
    const exp = expiresIn as unknown as Exclude<SignOptions['expiresIn'], undefined>;
    return jwt.sign({ ...user, jti }, secret, { expiresIn: exp });
  }

  refreshCookieOptions() {
    const maxAgeSec = parseExpirySeconds(mustGetEnv('JWT_REFRESH_EXPIRES_IN'));
    return {
      httpOnly: true,
      sameSite: 'lax' as const,
      secure: process.env.NODE_ENV === 'production',
      path: '/api/v1/auth/refresh',
      maxAge: maxAgeSec * 1000,
    };
  }
}

