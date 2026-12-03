/**
 * Member sessions and devices (DVC-001 to DVC-003, spec 15.26).
 *
 * Listing a member's own sessions, ending them, and the narrow thing an admin may do
 * about someone else's. Issuing a session belongs to the sign-in mechanism and is not
 * here.
 *
 * The rules this module holds:
 *
 * - A member sees their own sessions only, each with device, approximate place, sign-in
 *   and last activity, the current one marked (DVC-001 rules 1 and 5).
 * - The place is stated as an approximation with its error, and an unfamiliar row links
 *   sign-out and the password change (rules 2 and 4).
 * - Ending is immediate for both the next request and the refresh, and ending all keeps
 *   the current session only by an explicit choice (DVC-002 rules 1, 2 and 5).
 * - An admin ends all of a member's sessions with a reason and sees counts and times,
 *   never places or devices, and the last owner is refused with the transfer path named
 *   (DVC-003 rules 1, 2 and 5).
 */

export interface SessionRow {
  id: string
  memberId: string
  deviceDesc: string
  approxPlace: string
  signedInAt: string
  lastActiveAt: string
  endedAt: string | null
}

/** DVC-001 rule 2: the place is honest about how wrong it can be. */
export const PLACE_DERIVATION =
  'The place is a rough guess from the network address a session signed in from. It can be wrong by a city or more, and it is never exact.'

/** DVC-001 rule 4: an unfamiliar row carries its own remedy. */
export const UNFAMILIAR_SESSION_ACTIONS = [
  { action: 'sign out this session', why: 'ends it now' },
  {
    action: 'change your password',
    why: 'signing out does not change a password someone else knows',
  },
] as const

export interface SessionView {
  id: string
  deviceDesc: string
  approxPlace: string
  signedInAt: string
  lastActiveAt: string
  current: boolean
  placeNote: string
  actions: readonly { action: string; why: string }[]
}

/** DVC-001 rules 1, 2, 3 and 5: the member's own list, live, with the current row marked. */
export function listOwnSessions(input: {
  memberId: string
  currentSessionId: string
  sessions: readonly SessionRow[]
}): { rows: SessionView[]; currentMarked: boolean; placeNote: string } {
  const rows = input.sessions
    .filter((s) => s.memberId === input.memberId && s.endedAt === null)
    .map((s) => ({
      id: s.id,
      deviceDesc: s.deviceDesc,
      approxPlace: s.approxPlace,
      signedInAt: s.signedInAt,
      lastActiveAt: s.lastActiveAt,
      current: s.id === input.currentSessionId,
      placeNote: PLACE_DERIVATION,
      actions: UNFAMILIAR_SESSION_ACTIONS,
    }))
  return { rows, currentMarked: rows.some((r) => r.current), placeNote: PLACE_DERIVATION }
}

/** DVC-002 rules 1 and 5: an ended session is refused on the next request and on refresh. */
export function sessionUsable(session: SessionRow): { usable: boolean; reason?: string } {
  if (session.endedAt !== null) {
    return { usable: false, reason: 'This session was signed out. Sign in again to continue.' }
  }
  return { usable: true }
}

export interface SessionEnd {
  ok: boolean
  endedId?: string
  reason?: string
  audit?: { who: string; whoseSession: string; sessionId: string; at: string }
}

/** DVC-002 rule 1 and 4: ending one session is immediate and audited. */
export function endSession(input: {
  memberId: string
  session: SessionRow
  at: string
}): SessionEnd {
  if (input.session.memberId !== input.memberId) {
    return { ok: false, reason: 'That session does not belong to you.' }
  }
  return {
    ok: true,
    endedId: input.session.id,
    audit: {
      who: input.memberId,
      whoseSession: input.memberId,
      sessionId: input.session.id,
      at: input.at,
    },
  }
}

/** DVC-002 rule 2: both choices are stated in one line each, before the action. */
export function endAllChoices(): readonly { choice: string; consequence: string }[] {
  return [
    {
      choice: 'Keep this device signed in',
      consequence: 'Every other device is signed out now; this one keeps working.',
    },
    {
      choice: 'Sign out everywhere, including this device',
      consequence: 'Every device is signed out now, and you will sign in again here.',
    },
  ]
}

/** DVC-002 rule 3: the worried case says signing out is not enough and links the password change. */
export function endAllConfirmation(input: { keptCurrent: boolean; passwordChangeLink: string }): {
  line: string
  link: string
} {
  const line = input.keptCurrent
    ? 'Signed out on every other device. This device is still signed in.'
    : 'Signed out on every device, including this one.'
  return {
    line: `${line} Signing out does not change your password. If someone else has it, change it too.`,
    link: input.passwordChangeLink,
  }
}

/** DVC-002 rule 2: ending all, keeping the current session only when asked. */
export function endAllSessions(input: {
  memberId: string
  currentSessionId: string
  keepCurrent: boolean
  at: string
  sessions: readonly SessionRow[]
}): { endedIds: string[]; keptId: string | null } {
  const mine = input.sessions.filter((s) => s.memberId === input.memberId && s.endedAt === null)
  const endedIds = mine
    .filter((s) => !(input.keepCurrent && s.id === input.currentSessionId))
    .map((s) => s.id)
  return {
    endedIds,
    keptId:
      input.keepCurrent && mine.some((s) => s.id === input.currentSessionId)
        ? input.currentSessionId
        : null,
  }
}

/** DVC-003 rule 2: what an admin may see is counts and times. */
export function adminSessionSummary(input: { memberId: string; sessions: readonly SessionRow[] }): {
  activeCount: number
  lastActiveAt: string | null
  showsPlaces: false
  showsDevices: false
} {
  const mine = input.sessions.filter((s) => s.memberId === input.memberId && s.endedAt === null)
  const lastActiveAt = mine.reduce<string | null>(
    (latest, s) => (latest === null || s.lastActiveAt > latest ? s.lastActiveAt : latest),
    null,
  )
  return { activeCount: mine.length, lastActiveAt, showsPlaces: false, showsDevices: false }
}

export type AdminSessionEnd =
  | {
      ok: true
      endedCount: number
      audit: Record<string, unknown>
      memberEmail: { workspaceName: string; line: string }
    }
  | { ok: false; reason: string; path?: string }

/** DVC-003 rules 1, 3, 4 and 5: end-all with a reason, audited, emailed, and never the last owner. */
export function adminEndMemberSessions(input: {
  workspaceName: string
  adminId: string
  targetMemberId: string
  targetIsLastOwner: boolean
  reason: string
  at: string
  sessions: readonly SessionRow[]
}): AdminSessionEnd {
  if (input.reason.trim() === '') {
    return { ok: false, reason: "A reason is required to end a member's sessions." }
  }
  if (input.targetIsLastOwner) {
    return {
      ok: false,
      reason:
        "This member is the workspace's last owner. Ending their sessions would strand the workspace.",
      path: 'Transfer ownership first, then end the sessions.',
    }
  }
  const active = input.sessions.filter(
    (s) => s.memberId === input.targetMemberId && s.endedAt === null,
  )
  return {
    ok: true,
    endedCount: active.length,
    audit: {
      actor: input.adminId,
      member: input.targetMemberId,
      reason: input.reason,
      endedCount: active.length,
      at: input.at,
    },
    memberEmail: {
      workspaceName: input.workspaceName,
      line: `An admin of ${input.workspaceName} signed you out on all devices. Reason: ${input.reason}.`,
    },
  }
}

/** DVC-003 rule 4: the two admin actions are kept apart and said to be different. */
export function adminActionsCompared(): readonly { action: string; does: string }[] {
  return [
    {
      action: 'End sessions',
      does: 'signs the member out everywhere; they can sign in again at once',
    },
    {
      action: 'Suspend member',
      does: 'stops the member signing in at all until an admin lifts it; a separate action with its own consequences',
    },
  ]
}
