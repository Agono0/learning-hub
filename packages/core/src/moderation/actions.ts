/**
 * Enforcement actions, reversibility and appeals (spec SOC-505). Pure rules. A moderator warns,
 * mutes for a stated period, suspends for a stated period or removes content. Everything is
 * reversible except content removal, which is labelled as such before it is applied. A suspension
 * keeps the account readable and never blocks reviews, so a punishment cannot break a study streak.
 * A person appeals once per action within 14 days, and the appeal goes to a different moderator.
 */

export const ENFORCEMENT_KINDS = ['warn', 'mute', 'suspend', 'remove_content'] as const
export type EnforcementKind = (typeof ENFORCEMENT_KINDS)[number]

/** There is no permanent ban in the first version: a permanent action with no appeal path is a trap. */
export const MUTE_MAX_MS = 7 * 86_400_000
export const SUSPEND_MAX_MS = 90 * 86_400_000
export const APPEAL_WINDOW_MS = 14 * 86_400_000

export type EnforcementState = 'active' | 'expired' | 'lifted'
export type AppealState = 'none' | 'open' | 'upheld' | 'overturned'

export interface EnforcementAction {
  id: string
  target: string
  kind: EnforcementKind
  reason: string
  appliedBy: string
  /** Absent for a warn and for content removal, which has no period. */
  expiresAt: number | null
  appealState: AppealState
  liftedAt: number | null
  createdAt: number
}

export type EnforcementError =
  | { code: 'bad_kind' }
  | { code: 'reason_required' }
  | { code: 'expiry_required' }
  | { code: 'expiry_too_long' }
  | { code: 'expiry_in_past' }
  | { code: 'not_appealed' }
  | { code: 'appeal_window_closed' }
  | { code: 'already_appealed' }
  | { code: 'self_review' }
  | { code: 'irreversible' }

/** Content removal is the only action that cannot be undone, and the panel says so first. */
export function isReversible(kind: EnforcementKind): boolean {
  return kind !== 'remove_content'
}

export function applyAction(
  input: {
    id: string
    target: string
    kind: string
    reason: string
    appliedBy: string
    expiresAt?: number | null
  },
  now: number,
): { ok: true; action: EnforcementAction } | { ok: false; error: EnforcementError } {
  if (!(ENFORCEMENT_KINDS as readonly string[]).includes(input.kind)) {
    return { ok: false, error: { code: 'bad_kind' } }
  }
  const kind = input.kind as EnforcementKind
  if (!input.reason.trim()) return { ok: false, error: { code: 'reason_required' } }
  const timed = kind === 'mute' || kind === 'suspend'
  if (timed) {
    if (!input.expiresAt) return { ok: false, error: { code: 'expiry_required' } }
    if (input.expiresAt <= now) return { ok: false, error: { code: 'expiry_in_past' } }
    const max = kind === 'mute' ? MUTE_MAX_MS : SUSPEND_MAX_MS
    if (input.expiresAt - now > max) return { ok: false, error: { code: 'expiry_too_long' } }
  }
  return {
    ok: true,
    action: {
      id: input.id,
      target: input.target,
      kind,
      reason: input.reason.trim(),
      appliedBy: input.appliedBy,
      expiresAt: timed ? (input.expiresAt as number) : null,
      appealState: 'none',
      liftedAt: null,
      createdAt: now,
    },
  }
}

/** A lifted action is lifted; a timed one ends at its expiry; the rest stay active. */
export function actionState(action: EnforcementAction, now: number): EnforcementState {
  if (action.liftedAt !== null) return 'lifted'
  if (action.expiresAt !== null && action.expiresAt <= now) return 'expired'
  return 'active'
}

/**
 * What an account may still do. A suspension blocks writing and leaves reading, reviews and study
 * activity alone, so a punishment never damages a streak.
 */
export function mayWrite(actions: EnforcementAction[], target: string, now: number): boolean {
  return !actions.some(
    (a) => a.target === target && a.kind === 'suspend' && actionState(a, now) === 'active',
  )
}

/** Reviews are never blocked by an enforcement action, so a punishment cannot damage a streak. */
export function mayReview(_actions: EnforcementAction[], _target: string, _now: number): boolean {
  return true
}

/** An appeal is available once per action, for mute, suspend and removal, within 14 days. */
export function canAppeal(
  action: EnforcementAction,
  now: number,
): { ok: true } | { ok: false; error: EnforcementError } {
  if (action.kind === 'warn') return { ok: false, error: { code: 'not_appealed' } }
  if (action.appealState !== 'none') return { ok: false, error: { code: 'already_appealed' } }
  if (now - action.createdAt > APPEAL_WINDOW_MS) {
    return { ok: false, error: { code: 'appeal_window_closed' } }
  }
  return { ok: true }
}

/** The appeal goes to a moderator who did not take the original action. */
export function canDecideAppeal(
  action: EnforcementAction,
  decider: string,
): { ok: true } | { ok: false; error: EnforcementError } {
  if (action.appealState !== 'open') return { ok: false, error: { code: 'not_appealed' } }
  if (decider === action.appliedBy) return { ok: false, error: { code: 'self_review' } }
  return { ok: true }
}

/** Lifting restores what was removed, except content, which stays removed unless restored explicitly. */
export function canLift(
  action: EnforcementAction,
): { ok: true } | { ok: false; error: EnforcementError } {
  if (!isReversible(action.kind)) return { ok: false, error: { code: 'irreversible' } }
  if (action.liftedAt !== null) return { ok: false, error: { code: 'not_appealed' } }
  return { ok: true }
}
