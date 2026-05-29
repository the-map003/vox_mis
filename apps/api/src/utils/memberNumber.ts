import { prisma } from '../config/database.js';

export async function generateMemberNumber() {
  const last = await prisma.member.findFirst({
    orderBy: { createdAt: 'desc' },
    select: { memberNumber: true },
  });

  const next = (() => {
    if (!last?.memberNumber) return 1;
    const m = last.memberNumber.match(/(\d+)$/);
    if (!m) return 1;
    return Number(m[1]) + 1;
  })();

  return `VA-${String(next).padStart(5, '0')}`;
}

