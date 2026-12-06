/**
 * Why a queued change is not sending, and the one action that clears it (spec 12.22 HIS-281).
 *
 * Before this module a refused change carried the server's free text and nothing else: no closed
 * set to translate, no action to offer, and no way to tell "you are offline" from "the owner took
 * your permission away". Free text is also where a member's name leaks: a server that says "Ahmed
 * removed your edit access" names a person for something that is a role change.
 *
 * So the reasons are a closed set, every code maps to exactly one action, and the words for both
 * live in the message catalogs. This module holds codes, never sentences.
 */

/**
 * The closed set (rule 1). A new reason is a new code here plus its word in every language, never a
 * string a server can invent at runtime.
 */
export type QueueReasonCode =
  | 'offline'
  | 'session-expired'
  | 'permission-lost'
  | 'object-deleted'
  | 'payload-too-large'
  | 'server-refused'
  | 'unknown'

export const QUEUE_REASON_CODES: readonly QueueReasonCode[] = [
  'offline',
  'session-expired',
  'permission-lost',
  'object-deleted',
  'payload-too-large',
  'server-refused',
  'unknown',
]

/**
 * The one action a learner can take for a reason (rule 2). `wait` is an action: doing nothing until
 * the connection returns is the right move for an offline row, and saying so is better than offering
 * a retry button that will fail again.
 */
export type QueueAction = 'wait' | 'sign-in' | 'ask-owner' | 'discard' | 'reduce' | 'retry'

export const QUEUE_ACTIONS: readonly QueueAction[] = [
  'wait',
  'sign-in',
  'ask-owner',
  'discard',
  'reduce',
  'retry',
]

/**
 * Exactly one action per code. Typed as a full `Record`, so a code added to the set without an action
 * is a compile error rather than a row with no button.
 */
export const QUEUE_REASON_ACTION: Readonly<Record<QueueReasonCode, QueueAction>> = {
  offline: 'wait',
  'session-expired': 'sign-in',
  'permission-lost': 'ask-owner',
  'object-deleted': 'discard',
  'payload-too-large': 'reduce',
  'server-refused': 'retry',
  unknown: 'retry',
}

export function queueActionFor(code: QueueReasonCode): QueueAction {
  return QUEUE_REASON_ACTION[code]
}

/** A classified reason, with the evidence a person needs to act on it and a report to carry. */
export interface QueueReason {
  code: QueueReasonCode
  action: QueueAction
  /** The transport or server code, kept verbatim for a report (rule 5). */
  errorCode?: string
  /**
   * The workspace whose permission was lost, never the member who changed the role (rule 3). A
   * server sentence is not passed through, because it names a person for a role change.
   */
  workspace?: string
  /** Both numbers for a payload the server would not take (rule 4, COL-241). */
  limitBytes?: number
  sizeBytes?: number
}

export interface ClassifyInput {
  /** The server's own words, as the transport kept them. */
  text?: string | null
  /** The HTTP status when the failure had one. */
  status?: number | null
  /** The machine-readable code (`auth_required`, `timeout`, ...) when the error carried one. */
  code?: string | null
  /** The queue already knows the row is too big: this is the byte count it measured. */
  sizeBytes?: number
  /** The limit the caller compared against, when it knows it. */
  limitBytes?: number
  /** False when the device is offline right now. */
  online?: boolean
  /** The workspace the row belongs to, for a permission reason. */
  workspace?: string
}

/**
 * Read a failure into the closed set. The order matters: a device that is offline is offline whatever
 * the last error said, and a 401 is a sign-in problem even though it is also a 4xx refusal.
 */
export function classifyQueueFailure(input: ClassifyInput): QueueReason {
  const { text, status, code, sizeBytes, limitBytes, online = true, workspace } = input
  const errorCode = code ?? (typeof status === 'number' ? String(status) : undefined)
  const size = sizeBytes !== undefined && limitBytes !== undefined ? { sizeBytes, limitBytes } : {}

  if (online === false) return withDetail('offline', errorCode)
  if (code === 'timeout' || code === 'auth_required' || status === 401) {
    return withDetail('session-expired', errorCode)
  }
  if (status === 403) return withDetail('permission-lost', errorCode, workspace)
  if (status === 404) return withDetail('object-deleted', errorCode)
  if (status === 413) return { ...withDetail('payload-too-large', errorCode), ...size }

  const said = typeof text === 'string' ? text : ''
  if (/offline|network|failed to fetch|connection/i.test(said)) {
    return withDetail('offline', errorCode)
  }
  if (/sign in|signed out|unauthori[sz]ed|session|expired/i.test(said)) {
    return withDetail('session-expired', errorCode)
  }
  if (/permission|forbidden|not allowed|access/i.test(said)) {
    return withDetail('permission-lost', errorCode, workspace)
  }
  if (/not found|deleted|no longer exists/i.test(said)) {
    return withDetail('object-deleted', errorCode)
  }
  if (/too large|too big|payload|size limit/i.test(said)) {
    return { ...withDetail('payload-too-large', errorCode), ...size }
  }
  if (/refus|reject/i.test(said)) return withDetail('server-refused', errorCode)
  if (typeof status === 'number' && status >= 400) {
    return withDetail('server-refused', errorCode)
  }
  return withDetail('unknown', errorCode)
}

function withDetail(
  code: QueueReasonCode,
  errorCode?: string,
  workspace?: string,
): QueueReason {
  const reason: QueueReason = { code, action: QUEUE_REASON_ACTION[code] }
  if (errorCode !== undefined) reason.errorCode = errorCode
  if (workspace !== undefined && code === 'permission-lost') reason.workspace = workspace
  return reason
}

/** True when the reason carries the numbers a "too large" sentence has to state (rule 4). */
export function hasSizeNumbers(reason: QueueReason): reason is QueueReason & {
  limitBytes: number
  sizeBytes: number
} {
  return typeof reason.limitBytes === 'number' && typeof reason.sizeBytes === 'number'
}
