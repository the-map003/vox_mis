import type { Response } from 'express';
import { SystemRole } from '@vox/shared';
import { prisma } from '../config/database.js';
import type { AuthedRequest } from '../middleware/auth.middleware.js';

/** Regular members may only access their own linked member record. */
export async function assertMemberRecordAccess(
  req: AuthedRequest,
  res: Response,
  memberId: string,
): Promise<boolean> {
  if (req.user.role !== SystemRole.MEMBER) return true;

  const member = await prisma.member.findUnique({
    where: { userId: req.user.id },
    select: { id: true },
  });

  if (!member || member.id !== memberId) {
    res.status(403).json({ success: false, data: null, message: 'Forbidden' });
    return false;
  }

  return true;
}

export async function getLinkedMemberId(userId: string): Promise<string | null> {
  const member = await prisma.member.findUnique({
    where: { userId },
    select: { id: true },
  });
  return member?.id ?? null;
}
