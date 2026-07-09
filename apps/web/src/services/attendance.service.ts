import type { ApiResponse } from '@vox/shared';
import { api } from './api';

export type MyEventAvailability = {
  event: {
    id: string;
    title: string;
    type: string;
    eventDate: string;
    location: string | null;
  };
  willAttend: boolean | null;
  availabilityNote: string | null;
  availabilityAt: string | null;
  present: boolean;
};

export async function getMyEventAvailability(eventId: string) {
  const { data } = await api.get<ApiResponse<MyEventAvailability>>(`/attendance/event/${eventId}/my`);
  return data;
}

export type EventAvailabilityGroup = {
  event: {
    id: string;
    title: string;
    type: string;
    eventDate: string;
    location: string | null;
  };
  summary: {
    total: number;
    available: number;
    unavailable: number;
    undeclared: number;
  };
  available: Array<{
    id: string;
    firstName: string;
    lastName: string;
    memberNumber: string;
    voicePart: string | null;
    availabilityAt: string | null;
  }>;
  unavailable: Array<{
    id: string;
    firstName: string;
    lastName: string;
    memberNumber: string;
    voicePart: string | null;
    reason: string | null;
    availabilityAt: string | null;
  }>;
  undeclared: Array<{
    id: string;
    firstName: string;
    lastName: string;
    memberNumber: string;
    voicePart: string | null;
  }>;
};

export async function getUpcomingMemberAvailability() {
  const { data } = await api.get<ApiResponse<EventAvailabilityGroup[]>>('/attendance/upcoming-availability');
  return data;
}

export async function declareEventAvailability(
  eventId: string,
  body: { available: boolean; reason?: string },
) {
  const { data } = await api.post<ApiResponse<unknown>>(`/attendance/event/${eventId}/availability`, body);
  return data;
}

export type QuickAddMemberResult = {
  member: {
    id: string;
    firstName: string;
    lastName: string;
    memberNumber: string;
    voicePart: string | null;
  };
  present: boolean;
};

export async function quickAddMemberAtEvent(
  eventId: string,
  body: {
    firstName: string;
    lastName: string;
    voicePart?: string;
    phone?: string;
    present?: boolean;
  },
) {
  const { data } = await api.post<ApiResponse<QuickAddMemberResult>>(
    `/attendance/event/${eventId}/quick-member`,
    body,
  );
  return data;
}
