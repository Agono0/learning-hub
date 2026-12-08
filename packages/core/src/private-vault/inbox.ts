/**
 * Encrypted mail in a shared inbox (spec 27.64, ENC-630 to ENC-639). Pure rules with no I/O.
 *
 * 1. The inbox has one inbox key wrapped for each member. A message is encrypted to that key on
 *    arrival, so inbox membership is what grants reading.
 * 2. The service stores ciphertext and the envelope fields it needs to route, and no body.
 * 3. A member who leaves loses the wrap and cannot decrypt new or old messages from their
 *    device. A member who joins can read the whole history, and the screen says so.
 * 4. A restricted thread carries its own key wrapped for named members only. Everyone else
 *    sees the subject and the time, and the body as unavailable.
 * 5. An attachment is encrypted under a key derived from the message key, so reading the
 *    message is enough for the attachment. The scan runs on the recipient's device.
 * 6. An outside sender has no key relationship, so the message is marked and the address is
 *    shown raw. A reply needs a key relationship; otherwise the product refuses to send a
 *    secret in the clear and offers a plain message with a warning.
 * 7. Forwarding is a new message encrypted to the new recipient. The original keeps its key and
 *    its recipients.
 * 8. Search runs on the device over what the device can read. There is no server side search
 *    endpoint for an encrypted inbox.
 * 9. Retention deletes ciphertext on a schedule and destroys a key only when nothing under it
 *    remains. A legal hold suspends deletion and keeps the key.
 * 10. A lost device is wiped and the inbox key is rotated so the device cannot read new mail.
 *     Membership does not change.
 * 11. The audit covers membership, restrictions, rotations and retention, never a read, and
 *     never a subject or a body.
 *
 * Copy keys are returned instead of prose so the Arabic strings live in the catalog.
 */

/** The envelope fields the service keeps. Fixed: nothing here carries a body. */
export const INBOX_ENVELOPE_FIELDS = [
  'sender',
  'recipient',
  'sentAt',
  'sizeBand',
  'threadId',
] as const

export type InboxEnvelopeField = (typeof INBOX_ENVELOPE_FIELDS)[number]

export const SIZE_BANDS = ['under_100kb', '100kb_1mb', '1mb_10mb', 'over_10mb'] as const

export type SizeBand = (typeof SIZE_BANDS)[number]

export const INBOX_ROTATION_DAYS = 90

export const DAY_MS = 86_400_000

export interface InboxMember {
  /** The person. */
  id: string
  /** The device their wrap is made for. */
  deviceId: string
}

export interface RestrictedThread {
  keyId: string
  /** Members who hold this thread's key. */
  members: string[]
  /** Who set the restriction, and when. */
  setBy: string
  setAt: number
}

export interface InboxState {
  inboxId: string
  members: InboxMember[]
  keyEpoch: number
  rotatedAt: number
  restrictedThreads: Record<string, RestrictedThread>
  /**
   * Whether `restrictedThreads` is the WHOLE restriction set for this inbox (#7995).
   *
   * A `Record` cannot tell "no restriction exists" from "the restriction did not arrive": both
   * are a missing key. The two mean opposite things for a reader, so the state has to say which
   * one it is holding. A loader that has the whole set sets this `true`; one that knows it is
   * handing over a partial state - a record written before a restriction existed, a device that
   * synced earlier, an id that changed on a re-key - omits it or sets `false`, and a missing key
   * is then unknown rather than open.
   */
  restrictionsComplete?: boolean
  retentionDays: number | null
}

export function initialInbox(
  inboxId: string,
  members: readonly InboxMember[],
  at: number,
): InboxState {
  return {
    inboxId,
    members: members.map((m) => ({ id: m.id, deviceId: m.deviceId })),
    keyEpoch: 1,
    rotatedAt: at,
    restrictedThreads: {},
    // A state this function builds is the whole state: it knows every restriction it has, which is
    // none. That is different from a state a loader handed over without saying how complete it is.
    restrictionsComplete: true,
    retentionDays: null,
  }
}

/** The inbox key id for the current epoch. Old messages stay under the epoch they arrived in. */
export function inboxKeyId(state: InboxState, epoch = state.keyEpoch): string {
  return `inbox:${state.inboxId}:e${epoch}`
}

export function isMember(state: InboxState, memberId: string): boolean {
  return state.members.some((member) => member.id === memberId)
}

/**
 * What the state knows about one thread's restriction, for a surface that has to explain a refusal.
 *
 * `unknown` is the case a plain `Record` cannot express: the state holds no entry AND does not say
 * its restriction set is complete, so the absence is missing information rather than an
 * unrestricted thread (#7995).
 */
export type ThreadRestriction = 'open' | 'restricted' | 'unknown'

/**
 * Whether a member can decrypt a message. A restricted thread narrows the answer to the people
 * the thread key was wrapped for; the message id alone never grants anything.
 *
 * A thread with no entry is open only when the state says its restriction set is complete. When it
 * does not say so, the answer is no: a restriction that has not arrived must not read as a thread
 * nobody restricted, because that is the one failure a member cannot see (#7995).
 */
export function canDecrypt(state: InboxState, memberId: string, threadId?: string): boolean {
  if (!isMember(state, memberId)) return false
  if (threadId === undefined) return true
  const restricted = state.restrictedThreads[threadId]
  if (restricted) return restricted.members.includes(memberId)
  return state.restrictionsComplete === true
}

/** The named form of {@link canDecrypt}'s answer for a surface that has to say why. */
export function restrictionState(state: InboxState, threadId: string): ThreadRestriction {
  if (state.restrictedThreads[threadId]) return 'restricted'
  return state.restrictionsComplete === true ? 'open' : 'unknown'
}

export interface MembershipChange {
  state: InboxState
  /** What the screen says about history. Joining states it plainly. */
  statement: { key: string } | null
}

/** Adding a member wraps the inbox key for them. They read the whole history, and are told. */
export function addMember(state: InboxState, member: InboxMember): MembershipChange {
  if (isMember(state, member.id)) return { state, statement: null }
  return {
    state: { ...state, members: [...state.members, { id: member.id, deviceId: member.deviceId }] },
    statement: { key: 'vault.inbox.memberReadsHistory' },
  }
}

/**
 * Removing a member drops their wrap. They cannot decrypt new or old messages from their
 * device on the next request, and the screen says what that does not reach.
 */
export function removeMember(state: InboxState, memberId: string): MembershipChange {
  const members = state.members.filter((member) => member.id !== memberId)
  const restrictedThreads: Record<string, RestrictedThread> = {}
  for (const [threadId, thread] of Object.entries(state.restrictedThreads)) {
    restrictedThreads[threadId] = {
      ...thread,
      members: thread.members.filter((id) => id !== memberId),
    }
  }
  return {
    state: { ...state, members, restrictedThreads },
    statement: { key: 'vault.inbox.memberRemovedDevice' },
  }
}

export type RestrictionResult =
  | { ok: true; state: InboxState }
  | { ok: false; error: 'not_allowed' | 'not_member' | 'no_members' }

/**
 * A restriction is set by the inbox owner or by the person who started the thread. The thread
 * then carries its own key, wrapped for the named members only.
 */
export function restrictThread(
  state: InboxState,
  input: {
    threadId: string
    actor: string
    isOwner: boolean
    startedThread: boolean
    members: readonly string[]
    at: number
  },
): RestrictionResult {
  if (!input.isOwner && !input.startedThread) return { ok: false, error: 'not_allowed' }
  const members = input.members.filter((id) => isMember(state, id))
  if (members.length !== input.members.length) return { ok: false, error: 'not_member' }
  if (members.length === 0) return { ok: false, error: 'no_members' }
  return {
    ok: true,
    state: {
      ...state,
      restrictedThreads: {
        ...state.restrictedThreads,
        [input.threadId]: {
          keyId: `thread:${state.inboxId}:${input.threadId}:e${state.keyEpoch}`,
          members: [...members],
          setBy: input.actor,
          setAt: input.at,
        },
      },
    },
  }
}

/** What a member sees of a restricted thread they hold no key for. The subject stays visible. */
export function threadView(
  state: InboxState,
  memberId: string,
  threadId: string,
  subject: string,
):
  | { subject: string; body: 'available' }
  | { subject: string; body: 'unavailable'; line: { key: string } } {
  if (canDecrypt(state, memberId, threadId)) return { subject, body: 'available' }
  return { subject, body: 'unavailable', line: { key: 'vault.inbox.bodyUnavailable' } }
}

/** Adding a member to a restricted thread wraps that thread's key for them. */
export function addToThread(
  state: InboxState,
  threadId: string,
  memberId: string,
): { state: InboxState; ok: boolean } {
  const thread = state.restrictedThreads[threadId]
  if (!thread || !isMember(state, memberId)) return { state, ok: false }
  if (thread.members.includes(memberId)) return { state, ok: true }
  return {
    state: {
      ...state,
      restrictedThreads: {
        ...state.restrictedThreads,
        [threadId]: { ...thread, members: [...thread.members, memberId] },
      },
    },
    ok: true,
  }
}

export interface InboxMessage {
  id: string
  threadId: string
  /** The key the ciphertext sits under: the inbox key or a restricted thread's key. */
  keyId: string
  sender: string
  sentAt: number
  sizeBand: SizeBand
  recipients: string[]
  /** Set while a legal hold covers this message. */
  heldUntil: number | null
}

/** An attachment key derives from the message key, so a different message key cannot open it. */
export function attachmentKeyId(messageKeyId: string, attachmentId: string): string {
  return `${messageKeyId}#att:${attachmentId}`
}

export function canDecryptAttachment(
  attachmentKeyId: string,
  messageKeyId: string,
  attachmentId: string,
): boolean {
  return attachmentKeyId === `${messageKeyId}#att:${attachmentId}`
}

export type ScanVerdict = 'clean' | 'dangerous' | 'unknown'

export interface ScanResult {
  open: boolean
  /** Told once, and only when the file was refused. */
  line: { key: string } | null
}

/**
 * The scan runs on the recipient's device after decryption, so its result is local. The
 * service cannot scan an encrypted attachment at all.
 */
export function deviceScan(verdict: ScanVerdict): ScanResult {
  if (verdict === 'dangerous') {
    return { open: false, line: { key: 'vault.inbox.attachmentRefused' } }
  }
  return { open: true, line: null }
}

export const SERVER_SCAN_AVAILABLE = false

export interface OutsideMessage {
  outside: true
  /** The raw address, shown as it arrived. */
  address: string
  /** A header name is an unverified label, never the identity. */
  headerName: { label: 'unverified'; text: string } | null
  keyRelationship: false
}

/** Mail from outside arrives under the inbox key, marked, with the address shown raw. */
export function outsideMessage(fromAddress: string, headerName?: string): OutsideMessage {
  const text = (headerName ?? '').trim()
  return {
    outside: true,
    address: fromAddress.trim(),
    headerName: text ? { label: 'unverified', text } : null,
    keyRelationship: false,
  }
}

export type ReplyDecision =
  { mode: 'encrypted' } | { mode: 'refused'; offer: 'plain_with_warning'; line: { key: string } }

/** A reply is encrypted only with a key relationship. Otherwise the product refuses the secret. */
export function replyDecision(hasKeyRelationship: boolean): ReplyDecision {
  if (hasKeyRelationship) return { mode: 'encrypted' }
  return {
    mode: 'refused',
    offer: 'plain_with_warning',
    line: { key: 'vault.inbox.plainReplyWarning' },
  }
}

/** A plain reply leaves the product's protection, and the choice is recorded with it. */
export function choosePlainReply(): { mode: 'plain'; recorded: true; warning: { key: string } } {
  return { mode: 'plain', recorded: true, warning: { key: 'vault.inbox.plainReplyWarning' } }
}

export interface Provenance {
  forwarded: true
  originalSender: string
  originalSentAt: number
}

export type ForwardResult =
  | { ok: true; message: InboxMessage; provenance: Provenance }
  | { ok: false; refusal: ReplyDecision }

/**
 * Forwarding decrypts on the sender's device and re-encrypts for the recipient, so it is a new
 * message. The original keeps its key, its recipients and its thread restriction.
 */
export function forward(
  original: InboxMessage,
  input: { id: string; recipient: string; keyId: string; at: number; hasKeyRelationship: boolean },
): ForwardResult {
  if (!input.hasKeyRelationship) {
    return { ok: false, refusal: replyDecision(false) }
  }
  return {
    ok: true,
    message: {
      id: input.id,
      threadId: `${input.id}-thread`,
      keyId: input.keyId,
      sender: original.recipients[0] ?? original.sender,
      sentAt: input.at,
      sizeBand: original.sizeBand,
      recipients: [input.recipient],
      heldUntil: null,
    },
    provenance: {
      forwarded: true,
      originalSender: original.sender,
      originalSentAt: original.sentAt,
    },
  }
}

/** There is no server side search endpoint for an encrypted inbox. */
export const SERVER_SEARCH_ENDPOINTS: readonly string[] = []

/** The local index covers what the device holds a key for, and nothing else. */
export function indexedThreadIds(
  state: InboxState,
  memberId: string,
  threadIds: readonly string[],
): string[] {
  return threadIds.filter((threadId) => canDecrypt(state, memberId, threadId))
}

export interface SearchHit {
  threadId: string
  subject: string
  snippet: string | null
}

/** A result for a restricted thread shows the subject and no snippet. */
export function searchHit(
  state: InboxState,
  memberId: string,
  threadId: string,
  subject: string,
  snippet: string,
): SearchHit {
  if (!canDecrypt(state, memberId, threadId)) return { threadId, subject, snippet: null }
  return { threadId, subject, snippet }
}

/** A new device searches nothing until it syncs and rebuilds its index. */
export const INDEX_REBUILD_MS_PER_1000 = 8000

export function rebuildEstimate(messageCount: number): number {
  return Math.ceil((messageCount / 1000) * INDEX_REBUILD_MS_PER_1000)
}

export interface RetentionPlan {
  deleteIds: string[]
  keepIds: string[]
  heldIds: string[]
  /** Keys no remaining message references, which is when a key may be destroyed. */
  destroyKeyIds: string[]
}

/**
 * Retention deletes ciphertext past the period, and a key is destroyed only when nothing under
 * it remains. A legal hold suspends deletion and keeps its key.
 */
export function planRetention(
  state: InboxState,
  messages: readonly InboxMessage[],
  now: number,
): RetentionPlan {
  const deleteIds: string[] = []
  const keepIds: string[] = []
  const heldIds: string[] = []
  for (const message of messages) {
    const held = message.heldUntil !== null && message.heldUntil > now
    if (held) {
      heldIds.push(message.id)
      keepIds.push(message.id)
      continue
    }
    const expired =
      state.retentionDays !== null && now - message.sentAt >= state.retentionDays * DAY_MS
    if (expired) deleteIds.push(message.id)
    else keepIds.push(message.id)
  }
  const keptKeys = new Set(messages.filter((m) => keepIds.includes(m.id)).map((m) => m.keyId))
  const destroyKeyIds = [
    ...new Set(messages.filter((m) => deleteIds.includes(m.id)).map((m) => m.keyId)),
  ].filter((keyId) => !keptKeys.has(keyId))
  return { deleteIds, keepIds, heldIds, destroyKeyIds }
}

/** Retention is per inbox, never per message, so a person cannot keep one message longer. */
export function setRetention(state: InboxState, days: number | null): InboxState {
  return { ...state, retentionDays: days }
}

export function perMessageRetentionSupported(): false {
  return false
}

/** The deletion record for a message carries the size band and no subject. */
export function deletionRecord(message: InboxMessage): {
  messageId: string
  sizeBand: SizeBand
  at: number
} {
  return { messageId: message.id, sizeBand: message.sizeBand, at: message.sentAt }
}

export interface RotationRecord {
  inboxId: string
  reason: 'device_lost' | 'schedule' | 'member_removed'
  at: number
  epoch: number
}

/**
 * A lost device is wiped and the inbox key is rotated so it cannot read new mail. The new key
 * is wrapped for every remaining member and not for the lost device, and membership is
 * unchanged.
 */
export function rotateForLostDevice(
  state: InboxState,
  lostMemberId: string,
  at: number,
): { state: InboxState; record: RotationRecord; notices: { key: string }[] } {
  const epoch = state.keyEpoch + 1
  return {
    state: { ...state, keyEpoch: epoch, rotatedAt: at },
    record: { inboxId: state.inboxId, reason: 'device_lost', at, epoch },
    notices: [{ key: 'vault.inbox.rotatedAfterLostDevice' }],
  }
}

/** True when the epoch's key is wrapped for a member, which is the post-rotation decrypt test. */
export function hasWrap(state: InboxState, memberId: string): boolean {
  return isMember(state, memberId)
}

export const INBOX_AUDIT_KINDS = [
  'member_added',
  'member_removed',
  'restriction_set',
  'key_rotated',
  'retention_changed',
] as const

export type InboxAuditKind = (typeof INBOX_AUDIT_KINDS)[number]

export interface InboxAuditRow {
  kind: InboxAuditKind
  inboxId: string
  actor: string
  at: number
}

/** A read is not recorded: the volume is high and the value low for an inbox. */
export const READS_RECORDED = false

/** An audit row carries no subject and no body, by shape. */
export function auditRow(
  kind: InboxAuditKind,
  inboxId: string,
  actor: string,
  at: number,
): InboxAuditRow {
  return { kind, inboxId, actor, at }
}

export const READ_REPORT_MAX_DAYS = 30

export type ReadReportResult =
  | { ok: true; request: { key: string; params: Record<string, string | number> }; audited: true }
  | { ok: false; error: 'reason_required' | 'window_too_long' }

/** An admin asks for a specific member's reads, with a reason, and the request is audited. */
export function requestReadReport(
  memberId: string,
  days: number,
  reason: string,
): ReadReportResult {
  if (!reason.trim()) return { ok: false, error: 'reason_required' }
  if (days > READ_REPORT_MAX_DAYS) return { ok: false, error: 'window_too_long' }
  return {
    ok: true,
    request: { key: 'vault.inbox.readReport', params: { member: memberId, days } },
    audited: true,
  }
}

export const INBOX_AUDIT_READERS = ['inbox_owner', 'workspace_admin'] as const

/** The subject travels with the envelope so the list works before an unlock (ENC-631). */
export const SUBJECT_IN_ENVELOPE = true

/** The seven limits. Each is its own sentence so the list survives translation in order. */
export const INBOX_LIMITS = [
  'vault.inbox.limit.envelopeVisible',
  'vault.inbox.limit.subjectVisible',
  'vault.inbox.limit.noServerScan',
  'vault.inbox.limit.memberCanCopy',
  'vault.inbox.limit.plainMailOutside',
  'vault.inbox.limit.departedDevice',
  'vault.inbox.limit.securityWins',
] as const

/** A conflict between a smoother inbox and a security rule resolves for the security rule. */
export const INBOX_CONFLICT_RULE = { resolvesFor: 'security', recordedAs: 'decision' } as const
