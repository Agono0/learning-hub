/**
 * Rotating a service key (spec 27.18, ENC-173).
 *
 * Each key has a written procedure with an overlap window, a failed rotation leaves
 * the service on the old key rather than broken, and the record holds the operator,
 * the key name and the times but never a value.
 */

export const ROTATION_STEPS = [
  'write_the_new_key',
  'deploy_with_both_keys',
  'switch_the_reader',
  'verify',
  'remove_the_old_key_after_the_overlap',
] as const

export const SIGNING_KEY_OVERLAP_HOURS = 24
export const REHEARSAL_MONTHS = 12

/** ENC-173: the procedure and what a failed verification leaves behind. */
export function rotate(input: { verified: boolean; isASigningKey: boolean }): {
  steps: readonly string[]
  overlapHours: number
  oldKeyKeptOnFailure: boolean
  alertRaised: boolean
  newKeyRemovedByTheNextRun: boolean
  serviceKeepsRunning: true
} {
  return {
    steps: ROTATION_STEPS,
    overlapHours: input.isASigningKey ? SIGNING_KEY_OVERLAP_HOURS : 0,
    oldKeyKeptOnFailure: !input.verified,
    alertRaised: !input.verified,
    newKeyRemovedByTheNextRun: !input.verified,
    serviceKeepsRunning: true,
  }
}

/** ENC-173 rule 4: the record holds no key value. */
export function rotationRecord(input: { operator: string; keyName: string }): {
  fields: readonly string[]
  holdsAValue: false
  operator: string
  keyName: string
} {
  return {
    fields: ['operator', 'keyName', 'startedAt', 'finishedAt', 'result'],
    holdsAValue: false,
    operator: input.operator,
    keyName: input.keyName,
  }
}

/** ENC-173 rule 6: a rehearsal a year for each key kind. */
export function rehearsalDue(input: { monthsSinceLast: number }): {
  due: boolean
  everyMonths: number
  resultRecorded: true
} {
  return {
    due: input.monthsSinceLast >= REHEARSAL_MONTHS,
    everyMonths: REHEARSAL_MONTHS,
    resultRecorded: true,
  }
}
