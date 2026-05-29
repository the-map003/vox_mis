import { SystemRole } from '@vox/shared';

export type DocumentAccessRow = {
  uploadedById: string;
  visibleToRoles: string[];
};

export type Viewer = { id: string; role: string };

function normalizeRole(role: string): string {
  return role.trim().toUpperCase().replace(/\s+/g, '_');
}

export function isDocumentLeader(role: string): boolean {
  const r = normalizeRole(role);
  return r === SystemRole.SUPER_ADMIN || r === SystemRole.CHOIR_PRESIDENT;
}

/** President and Super Admin may view every document. */
export function canViewDocument(doc: DocumentAccessRow, viewer: Viewer): boolean {
  if (isDocumentLeader(viewer.role)) return true;
  if (doc.uploadedById === viewer.id) return true;
  if (!doc.visibleToRoles || doc.visibleToRoles.length === 0) return true;
  return doc.visibleToRoles.includes(normalizeRole(viewer.role));
}

/** President and Super Admin may delete any document; others only their own uploads. */
export function canDeleteDocument(doc: DocumentAccessRow, viewer: Viewer): boolean {
  if (isDocumentLeader(viewer.role)) return true;
  return doc.uploadedById === viewer.id;
}

export function parseVisibleToRoles(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((r) => normalizeRole(String(r))).filter(Boolean);
  }
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) return parseVisibleToRoles(parsed);
    } catch {
      return raw.split(',').map((r) => normalizeRole(r)).filter(Boolean);
    }
  }
  return [];
}
