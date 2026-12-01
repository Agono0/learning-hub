/**
 * When a merge conflict is allowed to interrupt (spec 26-local-sync LSYN-033 rules 1 to 4).
 *
 * Most conflicts are not worth the user's attention: field-level last-write-wins resolves them
 * cleanly, and interrupting for those teaches people to dismiss the card without reading it. A
 * conflict surfaces only when both devices changed the same field inside the same HLC window and
 * the values differ in meaning, and only for the fields where meaning lives in prose (rule 2).
 *
 * Everything here is pure. The UI reads `surface`, the merge writes `historyEntry`, and the audit
 * log gets `conflictLogEntry` - one decision, three consumers, no duplicated thresholds.
 */

/** Fields where a silent overwrite would lose something the user wrote (rule 2, proposal). */
export const PROSE_FIELDS = ['title', 'body', 'notes', 'description'] as const

export type ProseField = (typeof PROSE_FIELDS)[number]

/** Two writes inside this window count as "at the same time" for surfacing purposes (rule 2). */
export const CONFLICT_WINDOW_MS = 5 * 60 * 1000

export interface FieldWrite {
  value: string | null
  /** Hybrid logical clock of the write. */
  hlc: number
  /** Device that made the write, for the audit log. */
  deviceId: string
}

export interface ConflictDecision {
  /** True only for the narrow case rule 2 allows to interrupt. */
  surface: boolean
  /** The field as it stands after the merge: the newer write wins either way. */
  winner: FieldWrite
  loser: FieldWrite
  /** Why this decision, for tests and the audit log. */
  reason: 'resolved_silently' | 'same_window_prose_change' | 'not_prose_field'
}

function newest(a: FieldWrite, b: FieldWrite): [FieldWrite, FieldWrite] {
  return a.hlc >= b.hlc ? [a, b] : [b, a]
}

/**
 * Decides whether one field's two competing writes surface (rule 2) or resolve silently (rule 1).
 * The winner is the newer write in every case; surfacing never changes the merge result, it only
 * decides whether the user hears about it.
 */
export function decideFieldConflict(input: {
  field: string
  a: FieldWrite
  b: FieldWrite
  windowMs?: number
}): ConflictDecision {
  const [winner, loser] = newest(input.a, input.b)
  const window = input.windowMs ?? CONFLICT_WINDOW_MS
  const isProse = (PROSE_FIELDS as readonly string[]).includes(input.field)
  if (!isProse) {
    return { surface: false, winner, loser, reason: 'not_prose_field' }
  }
  const sameWindow = Math.abs(input.a.hlc - input.b.hlc) <= window
  const differs = (input.a.value ?? '') !== (input.b.value ?? '')
  if (!sameWindow || !differs) {
    return { surface: false, winner, loser, reason: 'resolved_silently' }
  }
  return { surface: true, winner, loser, reason: 'same_window_prose_change' }
}

/** One entry in the record history a keep-both writes (rule 3): the loser, never a duplicate row. */
export interface ConflictHistoryEntry {
  field: string
  /** The value that lost the field, preserved in history. */
  value: string | null
  deviceId: string
  hlc: number
  kind: 'conflict_loser'
}

/**
 * The history entry for the loser (rule 3). Keep-both never creates a second record: the losing
 * value goes into the winning record's history.
 */
export function keepBothHistoryEntry(field: string, loser: FieldWrite): ConflictHistoryEntry {
  return {
    field,
    value: loser.value,
    deviceId: loser.deviceId,
    hlc: loser.hlc,
    kind: 'conflict_loser',
  }
}

/** One line of the conflict audit log (rule 4): both values and the resolution. */
export interface ConflictLogEntry {
  field: string
  winnerValue: string | null
  winnerDeviceId: string
  loserValue: string | null
  loserDeviceId: string
  resolution: 'pick_one' | 'keep_both'
  surfacedAt: number
}

/** Builds the audit entry every surfaced conflict is logged with (rule 4). */
export function conflictLogEntry(
  field: string,
  decision: ConflictDecision,
  resolution: 'pick_one' | 'keep_both',
  surfacedAt: number,
): ConflictLogEntry {
  return {
    field,
    winnerValue: decision.winner.value,
    winnerDeviceId: decision.winner.deviceId,
    loserValue: decision.loser.value,
    loserDeviceId: decision.loser.deviceId,
    resolution,
    surfacedAt,
  }
}
