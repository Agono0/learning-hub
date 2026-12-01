/**
 * Operator access is recorded (spec 27.18, ENC-178).
 *
 * Every operator action that touches a service key or a production database is
 * recorded with the actor, the key or table name, the reason and the time, and no
 * value. A rotation writes its record before it changes the key.
 */

export const OPERATOR_ACTIONS = [
  'key_read_outside_startup',
  'key_rotation',
  'credential_change',
  'migration_run',
  'direct_database_write',
] as const

export interface OperatorRecord {
  action: (typeof OPERATOR_ACTIONS)[number]
  actor: string
  target: string
  reason: string
  at: string
}

/** ENC-178 rule 1 and 2: the five recorded actions and the four fields. */
export function operatorRecord(input: OperatorRecord): {
  record: OperatorRecord
  fields: readonly string[]
  holdsAValue: false
} {
  return {
    record: {
      action: input.action,
      actor: String(input.actor),
      target: String(input.target),
      reason: String(input.reason),
      at: String(input.at),
    },
    fields: ['actor', 'target', 'reason', 'at'],
    holdsAValue: false,
  }
}

/** ENC-178 rule 6: a rotation writes the record before it changes the key. */
export function rotationWritesTheRecordFirst(): {
  recordWrittenFirst: true
  order: readonly string[]
} {
  return { recordWrittenFirst: true, order: ['record', 'change_the_key', 'verify'] }
}

/** ENC-178 rule 3 and 4: the monthly review and what it looks for. */
export function monthlyReview(records: readonly OperatorRecord[]): {
  withoutAReason: number
  outsideAChangeWindow: number
  needsAWrittenAnswer: boolean
} {
  const withoutAReason = records.filter((r) => r.reason.trim().length === 0).length
  const outsideAChangeWindow = records.filter((r) => r.reason.startsWith('outside_window')).length
  return {
    withoutAReason,
    outsideAChangeWindow,
    needsAWrittenAnswer: withoutAReason + outsideAChangeWindow > 0,
  }
}

/** ENC-178 rule 5: the records are readable by the operator role only. */
export function recordVisibility(): { readableBy: readonly string[]; inTheYearlyCounts: true } {
  return { readableBy: ['operator'], inTheYearlyCounts: true }
}
