import type { SystemRole } from '@vox/shared';

/** Normalize role strings from JWT / DB (handles stray whitespace or casing). */
export function normalizeRole(role: string | undefined | null): SystemRole | undefined {
  if (!role || typeof role !== 'string') return undefined;
  const normalized = role.trim().toUpperCase().replace(/\s+/g, '_');
  return normalized as SystemRole;
}

/** Super Admin may perform any role-gated action in the app. */
export function isSuperAdmin(role: string | undefined | null): boolean {
  return normalizeRole(role) === 'SUPER_ADMIN';
}

export function hasAppRole(
  role: string | undefined | null,
  allowed: readonly string[],
): boolean {
  const normalized = normalizeRole(role);
  if (!normalized) return false;
  if (normalized === 'SUPER_ADMIN') return true;
  return (allowed as readonly string[]).includes(normalized);
}
