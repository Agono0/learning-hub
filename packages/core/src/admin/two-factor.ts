/**
 * Requiring two-factor sign-in (TWN-001 to TWN-003, spec 15.28).
 *
 * The workspace switch, its stated grace period, what a member without a factor sees on
 * either side of that grace, and the everyday recovery path when a factor is lost.
 *
 * The rules this module holds:
 *
 * - The switch is owner-only and refuses to turn on when the owner has no factor of their
 *   own, linking the setup instead (TWN-001 rules 1 and 2).
 * - The grace row states how many members still lack a factor and when the grace ends
 *   (rule 3), and turning the requirement off is audited like turning it on (rule 4).
 * - During grace a member is prompted at each sign-in; after it they are held at setup for
 *   that workspace only, and completing setup admits them with no admin step (TWN-002).
 * - A lost factor recovers through the member's own recovery codes or a time-delayed owner
 *   reset, never through break-glass, and a mid-wait sign-in voids the reset and tells the
 *   owner (TWN-003).
 */

export const TWO_FACTOR_GRACE_DAYS_OPTIONS = [7, 14, 30] as const

export type RequirementSwitch =
  | { ok: true; graceDays: number; audit: { actor: string; action: string; at: string } }
  | { ok: false; reason: string; setupLink: string }

/** TWN-001 rules 1 and 2: owner-only, and the owner needs a factor before requiring one. */
export function requirementSwitch(input: {
  actorRole: string
  actorId: string
  actorHasFactor: boolean
  graceDays: number
  setupLink: string
  at: string
}): RequirementSwitch {
  if (input.actorRole !== 'owner') {
    return {
      ok: false,
      reason: 'Only an owner can require a second factor for the workspace.',
      setupLink: input.setupLink,
    }
  }
  if (!input.actorHasFactor) {
    return {
      ok: false,
      reason:
        'Turn on your own second factor first. A workspace rule you cannot satisfy yourself would lock the workspace out of its own setting.',
      setupLink: input.setupLink,
    }
  }
  if (!TWO_FACTOR_GRACE_DAYS_OPTIONS.includes(input.graceDays as 7 | 14 | 30)) {
    return {
      ok: false,
      reason: `The grace period is one of ${TWO_FACTOR_GRACE_DAYS_OPTIONS.join(', ')} days.`,
      setupLink: input.setupLink,
    }
  }
  return {
    ok: true,
    graceDays: input.graceDays,
    audit: { actor: input.actorId, action: 'workspace.2fa.required', at: input.at },
  }
}

/** TWN-001 rule 3: the grace row, with the gap counted and the date named. */
export function graceRow(input: { membersWithoutFactor: number; graceEndsAt: string }): {
  membersWithoutFactor: number
  graceEndsAt: string
  line: string
} {
  return {
    membersWithoutFactor: input.membersWithoutFactor,
    graceEndsAt: input.graceEndsAt,
    line: `${input.membersWithoutFactor} member${input.membersWithoutFactor === 1 ? '' : 's'} still without a second factor. The grace period ends on ${input.graceEndsAt}.`,
  }
}

/** TWN-001 rule 4: lowering the bar is audited as its own event. */
export function requirementOffAudit(input: { actorId: string; at: string }): {
  actor: string
  action: string
  at: string
  line: string
} {
  return {
    actor: input.actorId,
    action: 'workspace.2fa.unrequired',
    at: input.at,
    line: 'Turning the requirement off is recorded like turning it on: lowering the bar is a security event worth a record.',
  }
}

export interface SignInGate {
  gated: boolean
  prompt: string | null
  daysLeft: number | null
  dismissible: boolean
  otherWorkspacesReachable: true
  noDataRiskLine: string
}

/** TWN-002 rules 1 to 5: the prompt during grace, the gate after it, and the workspace-only scope. */
export function signInGate(input: {
  workspaceName: string
  requirementOn: boolean
  graceEndsAt: string | null
  memberHasFactor: boolean
  now: string
}): SignInGate {
  const noDataRiskLine =
    'Your data is not at risk while you set this up. Being held here changes what you can reach, never what exists.'
  if (!input.requirementOn || input.memberHasFactor) {
    return {
      gated: false,
      prompt: null,
      daysLeft: null,
      dismissible: false,
      otherWorkspacesReachable: true,
      noDataRiskLine,
    }
  }
  const endsAt = input.graceEndsAt ? Date.parse(input.graceEndsAt) : null
  const now = Date.parse(input.now)
  if (endsAt !== null && now < endsAt) {
    const daysLeft = Math.ceil((endsAt - now) / 86_400_000)
    return {
      gated: false,
      prompt: `${input.workspaceName} requires a second factor. Set one up within ${daysLeft} day${daysLeft === 1 ? '' : 's'}.`,
      daysLeft,
      dismissible: true,
      otherWorkspacesReachable: true,
      noDataRiskLine,
    }
  }
  return {
    gated: true,
    prompt: `${input.workspaceName} requires a second factor before you can continue here.`,
    daysLeft: 0,
    dismissible: false,
    otherWorkspacesReachable: true,
    noDataRiskLine,
  }
}

/** TWN-002 rule 4: the member with no usable factor type has a named route to the owner. */
export function noFactorRoute(): { action: string; ownerSees: string } {
  return {
    action: 'Ask the workspace owner for help with a factor you can use',
    ownerSees:
      "the request with the member's name, so a device or accessibility limit can be solved",
  }
}

export interface FactorReset {
  completesAt: string
  notifications: readonly string[]
  audited: readonly string[]
}

/** TWN-003 rules 2 and 5: a stated wait, told at both ends, audited at every step. */
export function requestFactorReset(input: {
  requestedAt: string
  waitHours: number
  workspaceName: string
}): FactorReset {
  const completesAt = new Date(Date.parse(input.requestedAt) + input.waitHours * 3_600_000)
  return {
    completesAt: completesAt.toISOString(),
    notifications: [
      `Your factor reset for ${input.workspaceName} has started. It completes on ${completesAt.toISOString()}.`,
      `Your factor reset for ${input.workspaceName} is complete. Set a new factor at your next sign-in.`,
    ],
    audited: ['requested', 'completed'],
  }
}

/** TWN-003 rule 3: a sign-in with the lost factor during the wait voids the reset. */
export function voidResetBySignIn(input: { workspaceName: string }): {
  voided: true
  ownerNotified: true
  line: string
} {
  return {
    voided: true,
    ownerNotified: true,
    line: `A sign-in with the existing factor cancelled the reset for ${input.workspaceName}. The owner has been told.`,
  }
}

/** TWN-003 rules 1, 4 and 5: recovery codes first, and the reset removes rather than reveals. */
export function recoveryPaths(): readonly { path: string; detail: string }[] {
  return [
    {
      path: 'Your recovery codes',
      detail:
        'Use a code from your account settings at the sign-in prompt. This is the first path.',
    },
    {
      path: 'A reset approved by the workspace owner',
      detail:
        'If you have no codes, the owner can start a reset that completes after a waiting period. It removes your factor; it never shows it.',
    },
    {
      path: 'Break-glass access',
      detail:
        'A separate, exceptional workspace-level procedure. It is not the everyday path for a lost factor.',
    },
  ]
}

/** TWN-003 rule 4: completion leaves the member to set their own new factor. */
export function completeReset(): { factorRemoved: true; mustSetNewFactor: true; revealed: false } {
  return { factorRemoved: true, mustSetNewFactor: true, revealed: false }
}
