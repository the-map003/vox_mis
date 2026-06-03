import type { ApiResponse, JwtUser } from '@vox/shared';
import { api } from './api';

export type LoginInput = { email: string; password: string; rememberMe?: boolean };
export type LoginResult = { accessToken: string; user: JwtUser };

export type ProfileUser = {
  id: string;
  email: string;
  role: string;
  isActive: boolean;
  lastLoginAt: string | null;
  member: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string | null;
    whatsappNumber: string | null;
    memberNumber: string;
  } | null;
};

export type UpdateProfileInput = {
  email?: string;
  firstName?: string;
  lastName?: string;
  phone?: string | null;
  whatsappNumber?: string | null;
};

export type ChangePasswordInput = {
  currentPassword: string;
  newPassword: string;
};

export async function login(input: LoginInput) {
  const { data } = await api.post<ApiResponse<LoginResult>>('/auth/login', {
    email: input.email,
    password: input.password,
    rememberMe: input.rememberMe ?? false,
  });
  return data;
}

export async function refreshSession() {
  const { data } = await api.post<
    ApiResponse<LoginResult & { rememberMe?: boolean }>
  >('/auth/refresh');
  return data;
}

export async function getMe() {
  const { data } = await api.get<ApiResponse<ProfileUser>>('/auth/me');
  return data;
}

export async function updateProfile(body: UpdateProfileInput) {
  const { data } = await api.patch<ApiResponse<ProfileUser>>('/auth/profile', body);
  return data;
}

export async function changePassword(body: ChangePasswordInput) {
  const { data } = await api.patch<ApiResponse<unknown>>('/auth/change-password', body);
  return data;
}
