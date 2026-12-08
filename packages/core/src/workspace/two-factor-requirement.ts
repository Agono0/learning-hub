/**
 * Requiring two-factor sign-in for a workspace (TWN-001 to TWN-003, spec 15.28).
 *
 * The workspace rule that every member must use a second factor: turning it on,
 * the grace period for members without one, and the everyday case of someone who
 * loses their factor.
 *
 * The rules this module holds:
 *
 * - The switch is owner-only, and its screen states what will happen before it is
 *   flipped: the grace period's length, what members without a factor will see,
 *   and that the owner must already have a factor (rule 1).
 * - The owner turning it on must already have a second factor (rule 2): locking
 *   the rule behind something the owner lacks locks the workspace out of its own
 *   setting.
 * - The grace period is stated in days, and during it the settings row shows how
 *   many members still lack a factor and the date the grace ends (rule 3): the
 *   gap is managed, not discovered.
 */

/** The grace periods an owner may choose from, in days. */
export const TWO_FACTOR_GRACE_DAYS = [0, 7, 14, 30] as const

const DAY_MS = 24 * 60 * 60 * 1000

function addDays(day: string, days: number): string {
  return new Date(new Date(`${day}T00:00:00.000Z`).getTime() + days * DAY_MS)
    .toISOString()
    .slice(0, 10)
}

/** The refusal a screen can translate; `reason` stays the sentence the CLI and server print. */
export type TwoFactorRefusalKey =
  | 'security.policy.refusal.ownerOnly'
  | 'security.twoFactor.refusal.ownFactorFirst'
  | 'security.twoFactor.refusal.graceDays'

export type TwoFactorSwitchDecision =
  | {
      ok: true
      required: true
      graceDays: number
      graceEndsOn: string
      /** Rule 1: what the screen said before the flip. */
      announcedBeforeFlip: true
      /** Rule 3. */
      membersWithoutFactor: number
      audit: { action: 'workspace.two_factor.required'; actorId: string; graceDays: number }
      /** INV-001's interaction: joining now means setting a factor up. */
      changesWhatJoiningMeans: true
    }
  | { ok: false; reason: string; reasonKey: TwoFactorRefusalKey; params?: { days: string } }

/** Turn the requirement on. Owner-only, and the owner must have a factor (rules 1 and 2). */
export function requireTwoFactor(input: {
  actorIsOwner: boolean
  actorId: string
  actorHasFactor: boolean
  graceDays: number
  today: string
  membersWithoutFactor: number
}): TwoFactorSwitchDecision {
  if (!input.actorIsOwner)
    return {
      ok: false,
      reason: 'only the owner can require a second factor',
      reasonKey: 'security.policy.refusal.ownerOnly',
    }
  if (!input.actorHasFactor) {
    return {
      ok: false,
      reason:
        'set up your own second factor first; you cannot require of the workspace what you do not have',
      reasonKey: 'security.twoFactor.refusal.ownFactorFirst',
    }
  }
  if (!(TWO_FACTOR_GRACE_DAYS as readonly number[]).includes(input.graceDays)) {
    return {
      ok: false,
      reason: `choose a grace period from ${TWO_FACTOR_GRACE_DAYS.join(', ')} days`,
      reasonKey: 'security.twoFactor.refusal.graceDays',
      params: { days: TWO_FACTOR_GRACE_DAYS.join(', ') },
    }
  }
  return {
    ok: true,
    required: true,
    graceDays: input.graceDays,
    graceEndsOn: addDays(input.today, input.graceDays),
    announcedBeforeFlip: true,
    membersWithoutFactor: input.membersWithoutFactor,
    audit: {
      action: 'workspace.two_factor.required',
      actorId: input.actorId,
      graceDays: input.graceDays,
    },
    changesWhatJoiningMeans: true,
  }
}

export type TwoFactorStatus =
  | { state: 'not-required'; settingsRow: null }
  | {
      state: 'grace' | 'enforcing'
      settingsRow: { membersWithoutFactor: number; graceEndsOn: string; line: string }
    }

/** The settings row during and after the grace period (rule 3). */
export function twoFactorStatus(input: {
  required: boolean
  graceEndsOn: string
  today: string
  membersWithoutFactor: number
}): TwoFactorStatus {
  if (!input.required) return { state: 'not-required', settingsRow: null }
  const inGrace = input.today < input.graceEndsOn
  return {
    state: inGrace ? 'grace' : 'enforcing',
    settingsRow: {
      membersWithoutFactor: input.membersWithoutFactor,
      graceEndsOn: input.graceEndsOn,
      line: inGrace
        ? `${input.membersWithoutFactor} members still need a second factor. The grace period ends on ${input.graceEndsOn}.`
        : `${input.membersWithoutFactor} members still have no second factor and cannot reach this workspace.`,
    },
  }
}

/**
 * Rule: a member who loses their factor takes the everyday recovery path, not
 * break-glass. Break-glass is for the workspace's own lockout, not a lost phone.
 */
export function lostFactorPath(): {
  path: 'account-recovery'
  usesBreakGlass: false
  note: string
} {
  return {
    path: 'account-recovery',
    usesBreakGlass: false,
    note: 'Recover your account through account recovery. Break-glass access is for a workspace locked out of itself, not for a lost phone.',
  }
}

/** Turning the requirement off again is an owner act, and it is audited too. */
export function decideTwoFactorOff(input: { actorIsOwner: boolean; actorId: string }): {
  ok: boolean
  audit?: { action: 'workspace.two_factor.removed'; actorId: string }
  reason?: string
} {
  if (!input.actorIsOwner) return { ok: false, reason: 'only the owner can remove the requirement' }
  return { ok: true, audit: { action: 'workspace.two_factor.removed', actorId: input.actorId } }
}
