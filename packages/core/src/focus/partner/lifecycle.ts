/**
 * A pairing's life, on the server (spec 08 file 36, AMB-3400 and AMB-3402, F20).
 *
 * The transport is the app's own HTTP API with short polling - decided 2026-12-08 in
 * `docs/roadmap/area-4-focus-sessions-and-notes.md:295` - so this module is the state a poll reads
 * and the transitions an invite, a confirm and an end apply. It holds no database and no timer: the
 * row it returns is what a table stores and what a route answers.
 *
 * Three things it does not do, each because another module already does:
 *
 * - **It does not decide who may pair.** `canPair` in `membership.ts` is the only route in, and it
 *   needs both people in one workspace.
 * - **It does not build the invite.** `invite` in `pairing.ts` holds the two-person shape and the
 *   refusal for a third.
 * - **It does not choose what crosses the wire.** `payload` in `privacy.ts` is the three facts, and
 *   `pollFrame` below is that function and nothing else. **Adding a fourth field here is the leak
 *   `NEVER_SHARED` exists to prevent, however convenient the plumbing makes it** - a moved session
 *   between one person's own two devices carries a subject and a break rhythm, and it needs its own
 *   endpoint rather than a wider frame on this one.
 *
 * The one thing it does decide is the shared start moment: **the server names the instant**, so two
 * devices count to the same moment instead of each pressing at once. That is what the decision says
 * short polling would otherwise break.
 */
import { canPair } from './membership'
import { type Pairing, invite, startsWhenBothConfirmed } from './pairing'
import { payload } from './privacy'
import {
  INVITE_EXPIRY_MINUTES,
  PAIRING_COUNTDOWN_SECONDS,
  inviteExpired,
  sharedStartMs,
} from './timing'

/** Where a pairing is. `expired` and `ended` are both finished and are not the same fact. */
export type PairingStatus = 'invited' | 'running' | 'ended' | 'expired'

/** The row a table stores and a poll answers. */
export interface PairingRow {
  id: string
  workspaceId: string
  invitedBy: string
  invited: string
  /** Who has confirmed, in the order they did. Both, before anything starts. */
  confirmed: string[]
  status: PairingStatus
  invitedAtMs: number
  /** The shared start instant the server named on the second confirm; null until then. */
  startsAtMs: number | null
  plannedEndMs: number
  endedAtMs: number | null
}

export interface OpenInput {
  id: string
  workspaceId: string
  invitedBy: string
  invited: string
  /** Resolved through the workspace, never a stored address (`membership.ts` rule 7). */
  sharedWorkspace: boolean
  invitedIsMember: boolean
  nowMs: number
}

/**
 * An invite, or the reason there is none. The refusal for a third person comes from `pairing.ts`,
 * and the refusal for a stranger comes from `membership.ts`; neither is restated here.
 */
export function openPairing(input: OpenInput): PairingRow | { refused: string } {
  if (input.invitedBy === input.invited) return { refused: 'a person cannot pair with themselves' }
  if (!canPair({ sharedWorkspace: input.sharedWorkspace, invitedIsMember: input.invitedIsMember })) {
    return { refused: 'the invited person is not a member of a workspace you share' }
  }
  const created = invite(input.id, input.invitedBy, input.invited)
  if ('refused' in created) return created
  return {
    id: created.id,
    workspaceId: input.workspaceId,
    invitedBy: created.invitedBy,
    invited: input.invited,
    confirmed: [],
    status: 'invited',
    invitedAtMs: input.nowMs,
    startsAtMs: null,
    plannedEndMs: 0,
    endedAtMs: null,
  }
}

export type AcceptResult =
  | { ok: true; row: PairingRow; startsAtMs: number | null; countdownSeconds: number }
  | { ok: false; reason: 'expired' | 'not-invited' | 'already-finished' }

/** The shape `pairing.ts` reasons about, so its rules stay the only statement of them. */
function asPairing(row: PairingRow, confirmed: string[] = row.confirmed): Pairing {
  return {
    id: row.id,
    invitedBy: row.invitedBy,
    members: membersOf(row),
    confirmed,
    state: {
      running: row.status === 'running',
      ended: row.status === 'ended' || row.status === 'expired',
      plannedEndMs: row.plannedEndMs,
    },
  }
}

/**
 * One person confirms. When both have, the server names the shared start instant - the countdown
 * begins then, and the instant is the same number for both devices because it comes back in this
 * response rather than from either device's clock.
 */
export function acceptInvite(
  row: PairingRow,
  person: string,
  nowMs: number,
): AcceptResult {
  if (row.status === 'ended' || row.status === 'expired') return { ok: false, reason: 'already-finished' }
  if (person !== row.invited && person !== row.invitedBy) return { ok: false, reason: 'not-invited' }
  if (row.status === 'invited' && inviteExpired(row.invitedAtMs, nowMs)) {
    return { ok: false, reason: 'expired' }
  }
  const confirmed = row.confirmed.includes(person) ? row.confirmed : [...row.confirmed, person]
  const both = startsWhenBothConfirmed(asPairing(row, confirmed))
  return {
    ok: true,
    row: {
      ...row,
      confirmed,
      status: both ? 'running' : row.status,
      startsAtMs: both ? (row.startsAtMs ?? sharedStartMs(nowMs)) : row.startsAtMs,
    },
    startsAtMs: both ? (row.startsAtMs ?? sharedStartMs(nowMs)) : row.startsAtMs,
    countdownSeconds: PAIRING_COUNTDOWN_SECONDS,
  }
}

/** The planned end, recorded once both are running. It never changes a person's own length. */
export function planEnd(row: PairingRow, minutes: number): PairingRow {
  if (row.startsAtMs === null) return row
  return { ...row, plannedEndMs: row.startsAtMs + Math.max(0, minutes) * 60_000 }
}

/** An end, for both, with the one line `pairing.ts` carries. */
export function endAt(row: PairingRow, nowMs: number): PairingRow {
  if (row.status === 'ended' || row.status === 'expired') return row
  return { ...row, status: 'ended', endedAtMs: nowMs }
}

/** An invite nobody answered, closed by the clock rather than deleted, so it can be said. */
export function expireIfStale(row: PairingRow, nowMs: number): PairingRow {
  if (row.status !== 'invited') return row
  if (!inviteExpired(row.invitedAtMs, nowMs)) return row
  return { ...row, status: 'expired' }
}

/** How long an unanswered invite has, for a surface that wants to say it. */
export function inviteExpiryMs(row: PairingRow): number {
  return row.invitedAtMs + INVITE_EXPIRY_MINUTES * 60_000
}

/**
 * What a poll answers: the three facts, from the serializer that owns them, and nothing else. A
 * caller that wants a fourth field changes `privacy.ts` and its test, which is the point.
 */
export function pollFrame(row: PairingRow, nowMs: number): Record<string, unknown> {
  return payload({
    running: row.status === 'running',
    ended: row.status === 'ended' || row.status === 'expired',
    plannedEndMs: row.plannedEndMs,
  })
}

/** Both people in a pairing, for a route that has to name them to itself and not to the other. */
export function membersOf(row: PairingRow): string[] {
  return [row.invitedBy, row.invited]
}
