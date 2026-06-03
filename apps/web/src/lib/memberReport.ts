import { VOICE_PART_LABELS, VOICE_PARTS } from '@/lib/constants';

export type MemberReportListItem = {
  memberNumber: string;
  firstName: string;
  lastName: string;
  voicePart: string;
  status: string;
  phone: string | null;
  email: string | null;
  department: string | null;
};

export type MemberReportVoiceGroup = {
  voicePart: string;
  count: number;
  members: MemberReportListItem[];
};

export function voicePartLabel(part: string): string {
  return VOICE_PART_LABELS[part] ?? part.replace(/_/g, ' ');
}

export function memberFullName(m: MemberReportListItem): string {
  return `${m.firstName} ${m.lastName}`.trim();
}

export function formatMemberStatus(status: string): string {
  return status.charAt(0) + status.slice(1).toLowerCase().replace(/_/g, ' ');
}

/** Flat list sorted by standard voice order, then name. */
export function sortMembersForExport(members: MemberReportListItem[]) {
  const order = [...VOICE_PARTS, 'UNASSIGNED'];
  return [...members].sort((a, b) => {
    const aIdx = order.indexOf(a.voicePart as (typeof order)[number]);
    const bIdx = order.indexOf(b.voicePart as (typeof order)[number]);
    const ai = aIdx === -1 ? 99 : aIdx;
    const bi = bIdx === -1 ? 99 : bIdx;
    if (ai !== bi) return ai - bi;
    return `${a.lastName}${a.firstName}`.localeCompare(`${b.lastName}${b.firstName}`);
  });
}

export function memberTableRow(m: MemberReportListItem, index: number, voicePart?: string) {
  return {
    '#': index + 1,
    ...(voicePart !== undefined ? { 'Voice part': voicePartLabel(voicePart) } : {}),
    'Member #': m.memberNumber,
    'Last name': m.lastName,
    'First name': m.firstName,
    Status: formatMemberStatus(m.status),
    Department: m.department ?? '—',
    Phone: m.phone ?? '—',
    Email: m.email ?? '—',
  };
}

export function memberPdfRow(m: MemberReportListItem, index: number): (string | number)[] {
  return [
    index + 1,
    m.memberNumber,
    m.lastName,
    m.firstName,
    formatMemberStatus(m.status),
    m.department ?? '—',
    m.phone ?? '—',
  ];
}

export const MEMBER_PDF_HEAD = ['#', 'Member #', 'Last name', 'First name', 'Status', 'Department', 'Phone'];
