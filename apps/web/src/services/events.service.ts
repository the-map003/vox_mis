import type { ApiResponse } from '@vox/shared';
import { api } from './api';

export type EventListItem = {
  id: string;
  title: string;
  description: string | null;
  type: string;
  eventDate: string;
  endDate: string | null;
  location: string | null;
  isRecurring: boolean;
  recurringPattern: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  _count: { attendances: number };
};

export type EventDetail = {
  id: string;
  title: string;
  description: string | null;
  type: string;
  eventDate: string;
  endDate: string | null;
  location: string | null;
  isRecurring: boolean;
  recurringPattern: string | null;
  posterUrl: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  attendanceSummary: {
    total: number;
    present: number;
    absent: number;
    pending: number;
    rate: number;
    officialCount: number;
  };
  availabilitySummary: {
    totalMembers: number;
    available: number;
    unavailable: number;
    noResponse: number;
  };
};

export type CalendarData = {
  year: number;
  month: number;
  events: Record<string, Array<{ id: string; title: string; type: string; eventDate: string; location: string | null }>>;
};

export type AttendanceSheetMember = {
  id: string;
  firstName: string;
  lastName: string;
  memberNumber: string;
  voicePart: string | null;
  present: boolean | null;
  checkedAt: string | null;
  notes: string | null;
  willAttend?: boolean | null;
  availabilityNote?: string | null;
  availabilityAt?: string | null;
};

export type EventAttendance = {
  event: { id: string; title: string; type: string; eventDate: string; location: string | null };
  sheet: AttendanceSheetMember[];
};

export type EventListParams = {
  page?: number;
  pageSize?: number;
  type?: string;
  dateFrom?: string;
  dateTo?: string;
  upcoming?: boolean;
};

export async function listEvents(params: EventListParams) {
  const { data } = await api.get<ApiResponse<EventListItem[]>>('/events', { params });
  return data;
}

export async function getCalendarEvents(year: number, month: number) {
  const { data } = await api.get<ApiResponse<CalendarData>>('/events/calendar', { params: { year, month } });
  return data;
}

export async function getEvent(id: string) {
  const { data } = await api.get<ApiResponse<EventDetail>>(`/events/${id}`);
  return data;
}

export async function createEvent(body: Record<string, unknown>) {
  const { data } = await api.post<ApiResponse<EventListItem>>('/events', body);
  return data;
}

export async function updateEvent(id: string, body: Record<string, unknown>) {
  const { data } = await api.put<ApiResponse<EventListItem>>(`/events/${id}`, body);
  return data;
}

export async function deleteEvent(id: string) {
  const { data } = await api.delete<ApiResponse<unknown>>(`/events/${id}`);
  return data;
}

export async function bulkDeleteEvents(ids: string[]) {
  const { data } = await api.delete<ApiResponse<{ count: number }>>('/events/bulk', { data: { ids } });
  if (!data.success) throw new Error(data.message || 'Failed to delete selected events');
  return data;
}

export async function getEventAttendance(eventId: string) {
  const { data } = await api.get<ApiResponse<EventAttendance>>(`/attendance/event/${eventId}`);
  return data;
}

export async function saveEventAttendance(
  eventId: string,
  records: { memberId: string; present: boolean; notes?: string }[],
) {
  const { data } = await api.post<ApiResponse<unknown>>(`/attendance/event/${eventId}`, { records });
  return data;
}

export async function getAttendanceReport(params: { eventType?: string; dateFrom?: string; dateTo?: string }) {
  const { data } = await api.get<ApiResponse<{
    perEvent: Array<{ id: string; title: string; type: string; eventDate: string; total: number; present: number; absent: number; rate: number }>;
    perMember: Array<{ id: string; firstName: string; lastName: string; voicePart: string | null; present: number; total: number; absent: number; rate: number }>;
    perVoicePart: Array<{ voicePart: string; present: number; total: number; absent: number; rate: number }>;
    totalEvents: number;
  }>>('/attendance/reports', { params });
  return data;
}
