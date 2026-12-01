/**
 * Audit events for denied attempts (PRM-047). Pure: the repo passes the recent denial times and
 * gets a decision. Only sensitive actions record a denial, a denial is sampled to one event per
 * actor per capability per minute, and five denials of one capability by one actor in ten
 * minutes raise one `denials.repeated` event. A denied page read is never recorded, and a
 * request body never enters the event.
 */

/** PRM-047 rule 1. Each maps to the capability a refusal names. */
export const SENSITIVE_ACTIONS = [
  'export',
  'publish',
  'member_change',
  'token_creation',
  'workspace_delete',
  'grant_change',
] as const
export type SensitiveAction = (typeof SENSITIVE_ACTIONS)[number]

/** The capability ids a sensitive action is gated by (ids exist in `workspace/capabilities`). */
export const SENSITIVE_ACTION_CAPABILITIES: Readonly<Record<SensitiveAction, readonly string[]>> = {
  export: ['audit.read'],
  publish: ['sharing.publish'],
  member_change: ['members.invite', 'members.role', 'members.remove'],
  token_creation: ['settings.workspace'],
  workspace_delete: ['danger.delete-workspace'],
  grant_change: ['sharing.invite'],
}

export const DENIAL_SAMPLE_WINDOW_MS = 60_000
export const DENIAL_REPEAT_WINDOW_MS = 10 * 60_000
export const DENIAL_REPEAT_COUNT = 5
/** The banner on the security page looks back this far (PRM-047 UI). */
export const DENIAL_BANNER_WINDOW_MS = 24 * 3_600_000

export function isSensitiveCapability(capabilityId: string): boolean {
  return Object.values(SENSITIVE_ACTION_CAPABILITIES).some((ids) => ids.includes(capabilityId))
}

export interface DenialDecision {
  /** Write a `denied` event. False when the denial is not sensitive or is inside the sample window. */
  record: boolean
  /** Also write one `denials.repeated` event. */
  raiseRepeated: boolean
  reason: 'not_sensitive' | 'read_not_recorded' | 'sampled_out' | 'recorded'
}

/**
 * `recentDenialsMs` are the times (epoch ms) of this actor's earlier denials of this capability
 * that were RECORDED or counted. The repo counts attempts, including sampled-out ones, in
 * `attemptsInRepeatWindow`, because rule 5 counts denials, not events.
 */
export function decideDenial(input: {
  capabilityId: string
  /** 'read' for a page or content read, which is never recorded (rule 3). */
  kind: 'read' | 'action'
  nowMs: number
  lastRecordedMs: number | null
  attemptsInRepeatWindow: number
  repeatedAlreadyRaisedMs: number | null
}): DenialDecision {
  if (input.kind === 'read')
    return { record: false, raiseRepeated: false, reason: 'read_not_recorded' }
  if (!isSensitiveCapability(input.capabilityId)) {
    return { record: false, raiseRepeated: false, reason: 'not_sensitive' }
  }
  const repeated =
    input.attemptsInRepeatWindow + 1 >= DENIAL_REPEAT_COUNT &&
    (input.repeatedAlreadyRaisedMs === null ||
      input.nowMs - input.repeatedAlreadyRaisedMs >= DENIAL_REPEAT_WINDOW_MS)
  const sampledOut =
    input.lastRecordedMs !== null && input.nowMs - input.lastRecordedMs < DENIAL_SAMPLE_WINDOW_MS
  return {
    record: !sampledOut,
    raiseRepeated: repeated,
    reason: sampledOut ? 'sampled_out' : 'recorded',
  }
}
