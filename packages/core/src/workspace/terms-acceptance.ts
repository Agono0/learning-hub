/**
 * Recording members' terms acceptance (TOU-001 to TOU-003, spec 15.57).
 *
 * The record that a workspace's members agreed to the workspace's own terms when
 * the owner requires it: who accepted what, when, and what the text was. The app
 * is the record-keeper, never the author and never the enforcer of the text's
 * content.
 *
 * The rules this module holds:
 *
 * - The terms are the owner's own text, with a stated length bound and a version
 *   stamp the app assigns (rule 1). We never supply, review or improve the text.
 * - Acceptance happens inside the invitation flow: the terms are shown in full,
 *   the accept action is explicit, and nothing is pre-ticked (rule 2).
 * - Each acceptance records the member, the time with its timezone, the version
 *   stamp and the invitation it rode (rule 3).
 * - Declining the terms declines the invitation, stated plainly before the
 *   choice (rule 4).
 * - A workspace with no terms set has no gate and no empty record (rule 5).
 */

/** Stated length bound on the owner's text (rule 1). */
export const TERMS_MAX_CHARS = 20_000

export interface WorkspaceTerms {
  version: number
  text: string
  setBy: string
  setAt: string
}

export type SetTermsDecision =
  | {
      ok: true
      terms: WorkspaceTerms
      audit: { action: 'workspace.terms.set'; version: number; actorId: string }
      /** Rule 1: the app assigns the stamp and never edits the words. */
      appEditsText: false
      /** A new version gates new joiners only. */
      existingAcceptancesStay: true
    }
  | { ok: false; reason: string }

/** Set or replace the workspace's terms. Owner only; the version increments. */
export function setTerms(input: {
  actorIsOwner: boolean
  actorId: string
  currentVersion: number
  text: string
  setAt: string
}): SetTermsDecision {
  if (!input.actorIsOwner) return { ok: false, reason: 'only the owner sets the workspace terms' }
  const text = input.text.trim()
  if (text === '') return { ok: false, reason: 'the terms text is empty' }
  if (text.length > TERMS_MAX_CHARS) {
    return { ok: false, reason: `the terms text is longer than ${TERMS_MAX_CHARS} characters` }
  }
  const version = input.currentVersion + 1
  return {
    ok: true,
    terms: { version, text, setBy: input.actorId, setAt: input.setAt },
    audit: { action: 'workspace.terms.set', version, actorId: input.actorId },
    appEditsText: false,
    existingAcceptancesStay: true,
  }
}

/** What the join flow must show before the choice (rules 2 and 4). */
export function joinStep(input: { terms: WorkspaceTerms | null }): {
  gate: boolean
  showsTextInFull: boolean
  explicitAccept: boolean
  pretickedAnything: false
  declineDeclinesInvitation: true
  declineNote: string | null
} {
  if (input.terms === null) {
    return {
      gate: false,
      showsTextInFull: false,
      explicitAccept: false,
      pretickedAnything: false,
      declineDeclinesInvitation: true,
      declineNote: null,
    }
  }
  return {
    gate: true,
    showsTextInFull: true,
    explicitAccept: true,
    pretickedAnything: false,
    declineDeclinesInvitation: true,
    declineNote:
      'Declining the terms declines the invitation. Nothing is kept from a join that did not happen.',
  }
}

export type AcceptanceDecision =
  | {
      ok: true
      record: {
        memberId: string
        version: number
        acceptedAt: string
        timezone: string
        invitationId: string
      }
      event: 'member.terms_accepted'
    }
  | { ok: false; reason: string }

/** Record an acceptance (rule 3). No record without a version and an invitation. */
export function recordAcceptance(input: {
  terms: WorkspaceTerms | null
  memberId: string
  acceptedAt: string
  timezone: string
  invitationId: string
  explicitlyAccepted: boolean
}): AcceptanceDecision {
  if (input.terms === null)
    return { ok: false, reason: 'this workspace has no terms, so there is nothing to accept' }
  if (!input.explicitlyAccepted)
    return { ok: false, reason: 'acceptance must be an explicit action' }
  if (input.invitationId.trim() === '')
    return { ok: false, reason: 'an acceptance records the invitation it rode' }
  if (input.timezone.trim() === '')
    return { ok: false, reason: 'an acceptance records its timezone' }
  return {
    ok: true,
    record: {
      memberId: input.memberId,
      version: input.terms.version,
      acceptedAt: input.acceptedAt,
      timezone: input.timezone,
      invitationId: input.invitationId,
    },
    event: 'member.terms_accepted',
  }
}

/** Declining the terms declines the invitation, with the stated note (rule 4). */
export function recordDecline(input: { memberId: string; invitationId: string }): {
  invitationDeclined: true
  note: string
  event: 'member.terms_declined'
  recordKept: false
} {
  return {
    invitationDeclined: true,
    note: `The invitation ${input.invitationId} was declined because the terms were not accepted.`,
    event: 'member.terms_declined',
    recordKept: false,
  }
}

/**
 * Rule 3's limit: the record answers who accepted which text and when. It does
 * not answer whether the text was fair, and it is not a signature.
 */
export function acceptanceRecordLimits(): {
  answers: readonly string[]
  doesNotAnswer: readonly string[]
} {
  return {
    answers: [
      'who accepted',
      'which version of the text',
      'when, with its timezone',
      'which invitation',
    ],
    doesNotAnswer: ['whether the terms were fair', 'a handwritten signature'],
  }
}
