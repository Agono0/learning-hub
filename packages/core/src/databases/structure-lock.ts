/**
 * Database structure lock (DBS-071).
 *
 * A database has two lock levels beyond the default:
 * - `structure`: properties and views are fixed. Rows can still be added, edited, restored and
 *   deleted, so a team can keep working in a database whose columns are settled.
 * - `full`: the database is a finished archive. Nothing changes, rows included.
 *
 * The lock is stored by the caller next to the database. This module adds no field to
 * `DatabaseState`, so the state shape stays as it is. The rules are pure: a lock and a change go
 * in, a decision comes out. Every write path (UI, import, API, plugins) is meant to ask the same
 * question, so they cannot disagree. An unknown level fails closed: it is refused rather than
 * treated as open.
 */
import { DatabaseError } from './types'

export type DatabaseLockLevel = 'open' | 'structure' | 'full'

export interface DatabaseLock {
  readonly level: DatabaseLockLevel
}

export const OPEN_DATABASE_LOCK: DatabaseLock = { level: 'open' }

const KNOWN_LEVELS: readonly DatabaseLockLevel[] = ['open', 'structure', 'full']

/** Changes to the shape of a database: its properties and its views (rule 1). */
export const STRUCTURE_CHANGES = [
  'add_property',
  'delete_property',
  'rename_property',
  'change_property_type',
  'add_view',
  'delete_view',
] as const
export type StructureChange = (typeof STRUCTURE_CHANGES)[number]

/** Changes to the rows. A `full` lock refuses these too (rule 3). */
export const ROW_EDITS = ['add_row', 'edit_cell', 'delete_row', 'restore_row'] as const
export type RowEdit = (typeof ROW_EDITS)[number]

/** `structure_locked` names a shape lock; `database_locked` names a full lock. */
export type LockCode = 'structure_locked' | 'database_locked'

export type LockDecision = { allowed: true } | { allowed: false; code: LockCode }

export type LockLocale = 'en' | 'ar'

/**
 * The refusal text for each code, in both languages (rule 5). The wording says what cannot change
 * and nothing about the rows themselves, so a refusal does not reveal content.
 */
const MESSAGES: Record<LockCode, Record<LockLocale, string>> = {
  structure_locked: {
    en: 'This database structure is locked. Properties and views cannot be added, removed, renamed or changed.',
    ar: 'بنية هذه القاعدة مقفلة. لا يمكن إضافة الخصائص أو العروض أو حذفها أو إعادة تسميتها أو تغييرها.',
  },
  database_locked: {
    en: 'This database is locked. Its rows and its structure cannot be edited.',
    ar: 'هذه القاعدة مقفلة. لا يمكن تعديل صفوفها أو بنيتها.',
  },
}

export function lockMessage(code: LockCode, locale: LockLocale): string {
  return MESSAGES[code][locale]
}

function isKnownLevel(level: string): level is DatabaseLockLevel {
  return (KNOWN_LEVELS as readonly string[]).includes(level)
}

/** Whether a structure change may go ahead. Only an `open` database accepts one. */
export function checkStructureChange(lock: DatabaseLock, _change: StructureChange): LockDecision {
  if (!isKnownLevel(lock.level)) return { allowed: false, code: 'database_locked' }
  if (lock.level === 'open') return { allowed: true }
  return { allowed: false, code: lock.level === 'full' ? 'database_locked' : 'structure_locked' }
}

/** Whether a row edit may go ahead. Only a `full` lock refuses them. */
export function checkRowEdit(lock: DatabaseLock, _edit: RowEdit): LockDecision {
  if (!isKnownLevel(lock.level)) return { allowed: false, code: 'database_locked' }
  if (lock.level === 'full') return { allowed: false, code: 'database_locked' }
  return { allowed: true }
}

/**
 * Throws a DatabaseError carrying the code and the message in the requested language, for a write
 * path that prefers an exception to a decision object.
 */
export function assertStructureChange(
  lock: DatabaseLock,
  change: StructureChange,
  locale: LockLocale = 'en',
): void {
  const decision = checkStructureChange(lock, change)
  if (decision.allowed) return
  throw new DatabaseError(decision.code, lockMessage(decision.code, locale))
}

export function assertRowEdit(lock: DatabaseLock, edit: RowEdit, locale: LockLocale = 'en'): void {
  const decision = checkRowEdit(lock, edit)
  if (decision.allowed) return
  throw new DatabaseError(decision.code, lockMessage(decision.code, locale))
}
