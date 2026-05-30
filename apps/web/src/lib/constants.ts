export const VOICE_PARTS = [
  'SOPRANO',
  'MEZZO_SOPRANO',
  'ALTO',
  'TENOR',
  'BARITONE',
  'BASS',
] as const;

export const MEMBER_STATUSES = ['ACTIVE', 'INACTIVE', 'SUSPENDED', 'ALUMNI'] as const;

export const SYSTEM_ROLES = [
  'SUPER_ADMIN',
  'CHOIR_PRESIDENT',
  'TREASURER',
  'SECRETARY',
  'CHOIR_TRAINER',
  'DEPARTMENT_LEADER',
  'MEMBER',
] as const;

export const CONTRIBUTION_STATUSES = ['PAID', 'PENDING', 'OVERDUE', 'WAIVED'] as const;

export const TRANSACTION_TYPES = ['INCOME', 'EXPENSE'] as const;

export const EVENT_TYPES = ['MASS', 'REHEARSAL', 'MEETING', 'EVENT'] as const;

/** May delete any document (not only their own). */
export const DOCUMENT_DELETE_ANY_ROLES = ['SUPER_ADMIN', 'CHOIR_PRESIDENT'] as const;

export const DOCUMENT_VISIBILITY_PRESETS = [
  {
    id: 'ALL',
    label: 'Everyone',
    description: 'All signed-in users can view',
    roles: [] as string[],
  },
  {
    id: 'LEADERSHIP',
    label: 'President & Admin',
    description: 'Super Admin and Choir President only',
    roles: ['SUPER_ADMIN', 'CHOIR_PRESIDENT'],
  },
  {
    id: 'FINANCE',
    label: 'Finance team',
    description: 'President, Admin, Treasurer, Secretary',
    roles: ['SUPER_ADMIN', 'CHOIR_PRESIDENT', 'TREASURER', 'SECRETARY'],
  },
  {
    id: 'STAFF',
    label: 'Staff (no members)',
    description: 'All roles except regular members',
    roles: ['SUPER_ADMIN', 'CHOIR_PRESIDENT', 'TREASURER', 'SECRETARY', 'CHOIR_TRAINER', 'DEPARTMENT_LEADER'],
  },
  {
    id: 'CUSTOM',
    label: 'Custom roles',
    description: 'Pick who can view below',
    roles: null,
  },
] as const;

export const DOCUMENT_CATEGORIES = [
  'FINANCIAL',
  'MUSICAL',
  'ADMINISTRATIVE',
  'EVENT',
  'MEMBER',
  'OTHER',
] as const;

export const VOICE_PART_LABELS: Record<string, string> = {
  SOPRANO: 'Soprano',
  MEZZO_SOPRANO: 'Mezzo-Soprano',
  ALTO: 'Alto',
  TENOR: 'Tenor',
  BARITONE: 'Baritone',
  BASS: 'Bass',
};

export const STATUS_LABELS: Record<string, string> = {
  ACTIVE: 'Active',
  INACTIVE: 'Inactive',
  SUSPENDED: 'Suspended',
  ALUMNI: 'Alumni',
};

/** Roles that may view aggregate member stats (aligned with GET /members). */
export const MEMBER_STATS_ROLES = [
  'SUPER_ADMIN',
  'CHOIR_PRESIDENT',
  'SECRETARY',
  'TREASURER',
  'CHOIR_TRAINER',
  'DEPARTMENT_LEADER',
] as const;

/** Roles that may list departments (filters, member forms). Same as GET /departments. */
export const DEPARTMENT_READ_ROLES = MEMBER_STATS_ROLES;

/** Roles that may create, edit, or delete departments. */
export const DEPARTMENT_MANAGE_ROLES = ['SUPER_ADMIN', 'CHOIR_PRESIDENT', 'SECRETARY'] as const;

/** Roles that may create or edit member profiles. */
export const MEMBER_MANAGE_ROLES = ['SUPER_ADMIN', 'CHOIR_PRESIDENT', 'SECRETARY'] as const;

/** Roles that may archive members — sets status to Alumni (keeps history in the database). */
export const MEMBER_ARCHIVE_ROLES = MEMBER_MANAGE_ROLES;

/** @deprecated Use MEMBER_ARCHIVE_ROLES */
export const MEMBER_DELETE_ROLES = MEMBER_ARCHIVE_ROLES;

/** Roles that may permanently erase a member and their login from the database. */
export const MEMBER_PERMANENT_DELETE_ROLES = ['SUPER_ADMIN'] as const;

/** Roles with full finance management (budgets, income, expenses, approvals). */
export const FINANCE_MANAGE_ROLES = ['SUPER_ADMIN', 'CHOIR_PRESIDENT', 'TREASURER'] as const;

/** Roles that may access finance pages in the UI (view at minimum). */
export const FINANCE_VIEW_ROLES = ['SUPER_ADMIN', 'CHOIR_PRESIDENT', 'TREASURER', 'SECRETARY'] as const;

/** Roles that may create or edit events. */
export const EVENT_MANAGE_ROLES = [
  'SUPER_ADMIN',
  'CHOIR_PRESIDENT',
  'SECRETARY',
  'CHOIR_TRAINER',
  'DEPARTMENT_LEADER',
] as const;

/** Roles that may delete events, edit event details, and export event reports. */
export const EVENT_DELETE_ROLES = ['SUPER_ADMIN', 'CHOIR_PRESIDENT'] as const;

/** @deprecated Use EVENT_DELETE_ROLES */
export const EVENT_LEADER_ROLES = EVENT_DELETE_ROLES;

/** Roles that may take or edit event attendance. */
export const ATTENDANCE_MANAGE_ROLES = [
  'SUPER_ADMIN',
  'CHOIR_PRESIDENT',
  'SECRETARY',
  'CHOIR_TRAINER',
  'DEPARTMENT_LEADER',
] as const;

/** Roles that may manage organization settings tabs. */
export const SETTINGS_ORG_ROLES = ['SUPER_ADMIN', 'CHOIR_PRESIDENT'] as const;

/** Roles that may manage users and audit logs in settings. */
export const SETTINGS_ADMIN_ROLES = ['SUPER_ADMIN', 'CHOIR_PRESIDENT'] as const;

/** Roles that may view finance KPIs and transactions on the dashboard. */
export const FINANCE_DASHBOARD_ROLES = FINANCE_MANAGE_ROLES;

/** Roles that may record and manage contributions. */
export const CONTRIBUTION_MANAGE_ROLES = ['SUPER_ADMIN', 'CHOIR_PRESIDENT', 'TREASURER'] as const;

/** Regular members may view only their own contribution history. */
export const MEMBER_CONTRIBUTION_VIEW_ROLES = ['MEMBER'] as const;

/** Roles that may open organization reports (not regular members). */
export const REPORTS_VIEW_ROLES = [
  'SUPER_ADMIN',
  'CHOIR_PRESIDENT',
  'TREASURER',
  'SECRETARY',
  'CHOIR_TRAINER',
  'DEPARTMENT_LEADER',
] as const;

/** Roles that may list or browse all members. */
export const MEMBER_LIST_ROLES = MEMBER_STATS_ROLES;

/** Roles that may declare availability for upcoming events (self only). */
export const EVENT_AVAILABILITY_ROLES = ['MEMBER'] as const;

/** Roles that may view member availability declarations on the dashboard. */
export const EVENT_AVAILABILITY_VIEW_ROLES = [
  'SUPER_ADMIN',
  'CHOIR_PRESIDENT',
  'TREASURER',
  'SECRETARY',
  'CHOIR_TRAINER',
  'DEPARTMENT_LEADER',
] as const;

/** Roles that may view contribution summary on the dashboard. */
export const CONTRIBUTION_SUMMARY_ROLES = ['SUPER_ADMIN', 'CHOIR_PRESIDENT', 'TREASURER', 'SECRETARY'] as const;

export const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  CHOIR_PRESIDENT: 'President',
  TREASURER: 'Treasurer',
  SECRETARY: 'Secretary',
  CHOIR_TRAINER: 'Trainer',
  DEPARTMENT_LEADER: 'Dept Leader',
  MEMBER: 'Member',
};

export function hasRole(role: string | undefined, allowed: readonly string[]) {
  return !!role && allowed.includes(role);
}
