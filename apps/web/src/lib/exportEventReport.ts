import * as XLSX from 'xlsx';
import type { AttendanceSheetMember, EventDetail } from '@/services/events.service';
import { VOICE_PART_LABELS } from '@/lib/constants';
import { formatDateTime } from '@/lib/formatters';

function voiceLabel(part: string | null): string {
  if (!part) return '—';
  return VOICE_PART_LABELS[part] ?? part.replace(/_/g, ' ');
}

function attendanceStatus(present: boolean | null): string {
  if (present === null) return 'Not recorded';
  return present ? 'Present' : 'Absent';
}

function safeFilePart(value: string): string {
  return value.replace(/[^\w-]+/g, '_').replace(/^_+|_+$/g, '') || 'event';
}

export function exportEventToExcel(event: EventDetail, sheet: AttendanceSheetMember[]) {
  const wb = XLSX.utils.book_new();

  const summaryData: (string | number)[][] = [
    ['Event Report'],
    [],
    ['Field', 'Value'],
    ['Title', event.title],
    ['Type', event.type],
    ['Start date & time', formatDateTime(event.eventDate)],
    ['End date & time', event.endDate ? formatDateTime(event.endDate) : '—'],
    ['Location', event.location ?? '—'],
    ['Description', event.description ?? '—'],
    ['Recurring', event.isRecurring ? 'Yes' : 'No'],
    ...(event.isRecurring && event.recurringPattern
      ? [['Recurring pattern', event.recurringPattern]]
      : []),
    [],
    ['Attendance summary'],
    ['Total on sheet', event.attendanceSummary.total],
    ['Present', event.attendanceSummary.present],
    ['Absent', event.attendanceSummary.absent],
    ['Attendance rate', `${event.attendanceSummary.rate}%`],
    [],
    ['Generated at', formatDateTime(new Date().toISOString())],
  ];

  const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
  summarySheet['!cols'] = [{ wch: 22 }, { wch: 48 }];
  XLSX.utils.book_append_sheet(wb, summarySheet, 'Event Summary');

  const sorted = [...sheet].sort((a, b) => {
    const vpOrder = ['SOPRANO', 'MEZZO_SOPRANO', 'ALTO', 'TENOR', 'BARITONE', 'BASS'];
    const aIdx = vpOrder.indexOf(a.voicePart ?? '');
    const bIdx = vpOrder.indexOf(b.voicePart ?? '');
    if (aIdx !== bIdx) return (aIdx === -1 ? 99 : aIdx) - (bIdx === -1 ? 99 : bIdx);
    return `${a.lastName}${a.firstName}`.localeCompare(`${b.lastName}${b.firstName}`);
  });

  const attendanceRows = sorted.map((m) => ({
    'Member #': m.memberNumber,
    'First name': m.firstName,
    'Last name': m.lastName,
    'Voice part': voiceLabel(m.voicePart),
    Status: attendanceStatus(m.present),
    'Checked at': m.checkedAt ? formatDateTime(m.checkedAt) : '—',
    Notes:
      m.present === false && m.checkedAt
        ? (m.notes?.trim() || 'None')
        : (m.notes ?? ''),
  }));

  const attendanceSheet = XLSX.utils.json_to_sheet(attendanceRows);
  attendanceSheet['!cols'] = [
    { wch: 12 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 18 },
    { wch: 24 },
  ];
  XLSX.utils.book_append_sheet(wb, attendanceSheet, 'Attendance');

  const datePart = event.eventDate.slice(0, 10);
  const filename = `event_${safeFilePart(event.title)}_${datePart}.xlsx`;
  XLSX.writeFile(wb, filename);
}
