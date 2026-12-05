/**
 * Pairing with a person outside your workspace (spec 08 file 36, AMB-3404).
 * Workspace membership is the only route in.
 */

/** Rule 1: only people who can already see each other in a shared workspace. */
export function canPair(input: { sharedWorkspace: boolean; invitedIsMember: boolean }): boolean {
  return input.sharedWorkspace && input.invitedIsMember
}

/** Rule 1: no pairing by raw address. */
export function pairingByAddress(): false {
  return false
}

/** Rule 2: the invite names the person as they appear in the workspace, and nothing more. */
export function inviteName(workspaceName: string): { name: string; extraProfile: null } {
  return { name: workspaceName, extraProfile: null }
}

/** Rule 3: no workspace name, role or page of the other person is revealed. */
export function revealsOtherWorkspace(): false {
  return false
}

/** Rule 4: lost access ends the pairing at the next session boundary, not renewed. */
export function afterAccessLost(
  nowMs: number,
  sessionBoundaryMs: number,
): { endsAtMs: number; renewed: false } {
  return { endsAtMs: Math.max(nowMs, sessionBoundaryMs), renewed: false }
}

/** Rule 5: no guest link, no public view. */
export function fromGuestLink(): false {
  return false
}

/** Rule 7: membership is resolved through the workspace, not a stored address list. */
export function resolvesThroughMembership(): true {
  return true
}
