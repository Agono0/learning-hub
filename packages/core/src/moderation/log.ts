/**
 * The moderation log (spec SOC-506). Pure rules. Every moderator action writes a row and nothing
 * skips it: the log is append-only, a correction is a new row pointing at the old one, and the
 * account owner reads the rows about themselves with the actor reduced to a role and a short id.
 */

export const MODERATOR_ROLES = ['moderator', 'senior_moderator'] as const
export type ModeratorRole = (typeof MODERATOR_ROLES)[number]

/** What the log records. Reading a private snapshot is an action like any other. */
export const LOG_KINDS = [
  'warn',
  'remove_message',
  'mute',
  'suspend',
  'restore',
  'lift_limit',
  'decide_appeal',
  'snapshot_read',
  'correction',
] as const
export type LogKind = (typeof LOG_KINDS)[number]

export interface LogEntry {
  id: string
  actorId: string
  actorRole: ModeratorRole
  targetKind: string
  targetId: string
  kind: LogKind
  reason: string
  /** State before and after, as JSON text, so a reviewer can see what changed. */
  before: string | null
  after: string | null
  /** The row this one corrects, when it is a correction. */
  correctsId: string | null
  at: number
}

export type LogError =
  | { code: 'bad_kind' }
  | { code: 'reason_required' }
  | { code: 'target_required' }
  | { code: 'not_moderator' }
  | { code: 'senior_only' }
  | { code: 'own_case' }
  | { code: 'correction_needs_target' }

export function isModerator(role: string | null | undefined): role is ModeratorRole {
  return !!role && (MODERATOR_ROLES as readonly string[]).includes(role)
}

/** Only a senior moderator suspends an account or decides an appeal. */
export function canSuspend(role: string | null | undefined): boolean {
  return role === 'senior_moderator'
}

/** A moderator cannot act on their own report, their own account or a person they reported. */
export function canActOn(actorId: string, targetId: string, reportedByActor: boolean): boolean {
  if (actorId === targetId) return false
  return !reportedByActor
}

export function appendEntry(
  input: {
    id: string
    actorId: string
    actorRole: string
    targetKind: string
    targetId: string
    kind: string
    reason: string
    before?: string | null
    after?: string | null
    correctsId?: string | null
  },
  now: number,
): { ok: true; entry: LogEntry } | { ok: false; error: LogError } {
  if (!isModerator(input.actorRole)) return { ok: false, error: { code: 'not_moderator' } }
  if (!(LOG_KINDS as readonly string[]).includes(input.kind)) {
    return { ok: false, error: { code: 'bad_kind' } }
  }
  if (!input.reason.trim()) return { ok: false, error: { code: 'reason_required' } }
  if (!input.targetId.trim()) return { ok: false, error: { code: 'target_required' } }
  if (input.correctsId && input.kind !== 'correction') {
    return { ok: false, error: { code: 'correction_needs_target' } }
  }
  if (
    (input.kind === 'suspend' || input.kind === 'decide_appeal') &&
    !canSuspend(input.actorRole)
  ) {
    return { ok: false, error: { code: 'senior_only' } }
  }
  return {
    ok: true,
    entry: {
      id: input.id,
      actorId: input.actorId,
      actorRole: input.actorRole as ModeratorRole,
      targetKind: input.targetKind,
      targetId: input.targetId,
      kind: input.kind as LogKind,
      reason: input.reason.trim(),
      before: input.before ?? null,
      after: input.after ?? null,
      correctsId: input.correctsId ?? null,
      at: now,
    },
  }
}

/** The owner's view: their own rows, with the actor cut down to a role and a short id. */
export function ownerView(
  entries: LogEntry[],
  targetId: string,
): {
  id: string
  kind: LogKind
  reason: string
  actorRole: ModeratorRole
  actorRef: string
  at: number
}[] {
  return entries
    .filter((e) => e.targetId === targetId)
    .map((e) => ({
      id: e.id,
      kind: e.kind,
      reason: e.reason,
      actorRole: e.actorRole,
      actorRef: e.actorId.slice(0, 6),
      at: e.at,
    }))
}

/** The shape a senior moderator exports: the stored rows, newest last. */
export function exportShape(entries: LogEntry[]): string {
  return JSON.stringify([...entries].sort((a, b) => a.at - b.at))
}
