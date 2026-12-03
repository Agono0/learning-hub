/**
 * Audit trail for manual session edits (STS-003.3).
 *
 * A session record may be corrected by hand, and the correction has to be
 * visible: what the value was, what it became, when, and by whom. Two rules
 * come out of that. The log is append only, so an earlier entry can never be
 * rewritten into agreement with a later one. And a session that a person
 * edited by hand does not count toward league points, because a leaderboard
 * that rewards typed-in minutes rewards typing.
 *
 * The log stores field values only. A note is referenced by id, never copied,
 * so the audit trail cannot leak note text that the note itself protects.
 */

/** The session fields a hand edit may touch, in a stable report order. */
export const AUDITED_FIELDS = ['focusedSeconds', 'endedAt', 'rating', 'noteId'] as const

export type AuditedField = (typeof AUDITED_FIELDS)[number]

/** A single field's before and after value. A missing value is null, not undefined. */
export interface FieldChange {
  field: AuditedField
  before: string | number | null
  after: string | number | null
}

/** Who made the edit. Only a hand edit costs league points. */
export type EditActor = 'user' | 'import' | 'repair'

export interface SessionEditEntry {
  id: string
  sessionId: string
  editedAt: string
  actor: EditActor
  /** True when the edit landed outside the session edit window (STS-001 rule 4). */
  correction: boolean
  changes: readonly FieldChange[]
}

export interface EditAuditSummary {
  edits: number
  fields: readonly AuditedField[]
  firstEditedAt: string | null
  lastEditedAt: string | null
  excludedFromLeague: boolean
}

/** Values read from a record; a field that is not set reads as null. */
export type AuditedValues = Partial<Record<AuditedField, string | number | null>>

function valueOf(values: AuditedValues, field: AuditedField): string | number | null {
  const raw = values[field]
  return raw === undefined ? null : raw
}

/**
 * The fields that actually changed, in the fixed report order. An edit that
 * changes nothing produces no changes and therefore no log entry.
 */
export function diffSessionFields(before: AuditedValues, after: AuditedValues): FieldChange[] {
  const changes: FieldChange[] = []
  for (const field of AUDITED_FIELDS) {
    const was = valueOf(before, field)
    const now = valueOf(after, field)
    if (was !== now) changes.push({ field, before: was, after: now })
  }
  return changes
}

/**
 * Builds the log entry for one edit, or null when the edit changed nothing.
 * Throws rather than writing an entry that could not be trusted later: an
 * empty id, an empty session id, or an unparseable timestamp.
 */
export function buildEditEntry(input: {
  id: string
  sessionId: string
  editedAt: string
  actor: EditActor
  correction: boolean
  before: AuditedValues
  after: AuditedValues
}): SessionEditEntry | null {
  if (!input.id) throw new Error('edit id is required')
  if (!input.sessionId) throw new Error('sessionId is required')
  if (!Number.isFinite(Date.parse(input.editedAt))) throw new Error('editedAt must be a timestamp')
  const changes = diffSessionFields(input.before, input.after)
  if (changes.length === 0) return null
  return {
    id: input.id,
    sessionId: input.sessionId,
    editedAt: input.editedAt,
    actor: input.actor,
    correction: input.correction,
    changes,
  }
}

/**
 * Appends an entry. The log is append only: a duplicate id is refused, so a
 * caller cannot quietly replace what an earlier entry recorded.
 */
export function appendEditLog(
  log: readonly SessionEditEntry[],
  entry: SessionEditEntry,
): SessionEditEntry[] {
  if (log.some((e) => e.id === entry.id)) {
    throw new Error(`edit entry ${entry.id} is already logged; the log is append only`)
  }
  return [...log, entry]
}

/** One session's entries, oldest first, ties broken by id so the order is stable. */
export function editsForSession(
  log: readonly SessionEditEntry[],
  sessionId: string,
): SessionEditEntry[] {
  return log
    .filter((e) => e.sessionId === sessionId)
    .sort((a, b) => {
      const byTime = Date.parse(a.editedAt) - Date.parse(b.editedAt)
      return byTime !== 0 ? byTime : a.id < b.id ? -1 : a.id > b.id ? 1 : 0
    })
}

/**
 * True when the trail can be read as a chain: the first entry's before value
 * is the original, and each later entry's before value matches the value the
 * previous entry left behind. A broken chain means an edit happened off the
 * log, and the summary cannot be trusted.
 */
export function auditTrailIsComplete(log: readonly SessionEditEntry[], sessionId: string): boolean {
  const entries = editsForSession(log, sessionId)
  const current = new Map<AuditedField, string | number | null>()
  for (const entry of entries) {
    for (const change of entry.changes) {
      if (current.has(change.field) && current.get(change.field) !== change.before) return false
      current.set(change.field, change.after)
    }
  }
  return true
}

/** A hand edit, or a correction, takes the session out of league points. */
export function isExcludedFromLeague(log: readonly SessionEditEntry[], sessionId: string): boolean {
  return editsForSession(log, sessionId).some((e) => e.actor === 'user' || e.correction)
}

export function summarizeEdits(
  log: readonly SessionEditEntry[],
  sessionId: string,
): EditAuditSummary {
  const entries = editsForSession(log, sessionId)
  const fields = new Set<AuditedField>()
  for (const entry of entries) for (const change of entry.changes) fields.add(change.field)
  return {
    edits: entries.length,
    fields: AUDITED_FIELDS.filter((f) => fields.has(f)),
    firstEditedAt: entries.length > 0 ? entries[0]!.editedAt : null,
    lastEditedAt: entries.length > 0 ? entries[entries.length - 1]!.editedAt : null,
    excludedFromLeague: isExcludedFromLeague(log, sessionId),
  }
}

/**
 * What the record shows beside an edited session: how many hand edits and
 * which fields. The copy itself comes from the message catalog, so this stays
 * a value rather than an English sentence. Null when nothing was logged.
 */
export function editNotice(
  log: readonly SessionEditEntry[],
  sessionId: string,
): { count: number; fields: AuditedField[] } | null {
  const entries = editsForSession(log, sessionId)
  if (entries.length === 0) return null
  const seen = new Set<AuditedField>()
  for (const entry of entries) for (const change of entry.changes) seen.add(change.field)
  return { count: entries.length, fields: AUDITED_FIELDS.filter((f) => seen.has(f)) }
}
