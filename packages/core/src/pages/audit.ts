/**
 * The page audit log (spec 04 PGS-560 to PGS-562). Pure: the caller records what it did, and these
 * helpers decide the action name and how a row reads, so the list says the same thing everywhere.
 */
export type AuditAction =
  'create' | 'edit' | 'rename' | 'lock' | 'unlock' | 'trash' | 'restore' | 'share'

export const AUDIT_ACTIONS: readonly AuditAction[] = [
  'create',
  'edit',
  'rename',
  'lock',
  'unlock',
  'trash',
  'restore',
  'share',
]

/** What a page patch amounts to in the log: the strongest change it carries. */
export function auditActionFor(patch: {
  title?: string
  icon?: string | null
  locked?: boolean
  markdown?: string
}): AuditAction {
  if (patch.locked === true) return 'lock'
  if (patch.locked === false) return 'unlock'
  if (patch.title !== undefined) return 'rename'
  if (patch.markdown !== undefined) return 'edit'
  return 'edit'
}

export interface AuditRow {
  id: string
  action: AuditAction
  actorId: string
  detail: string | null
  createdAt: number
}

/** The audit key for one action, and the fields a row carries. */
export function auditEntryKey(action: AuditAction): string {
  return `audit.action.${action}`
}
