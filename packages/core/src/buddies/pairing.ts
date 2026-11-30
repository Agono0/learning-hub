/**
 * Study buddies (spec SOC-1001, SOC-1002, SOC-1004). Pure rules: pairing by invite and accept,
 * a cap of three active pairings, dormancy after 30 days, the allow-list projection a buddy can
 * see, and peer checks with a fixed verdict list. A buddy never sees card text, answers, notes,
 * grades or another course. Numbers marked proposal in the spec are named constants here.
 */

export const MAX_ACTIVE_PAIRINGS = 3
export const DORMANT_AFTER_MS = 30 * 86_400_000
export const PEER_CHECK_TEXT_MAX = 2000
export const PEER_CHECK_COMMENT_MAX = 1000
export const PEER_CHECK_EXPIRES_MS = 7 * 86_400_000
export const MAX_OPEN_CHECKS_PER_PAIRING = 5
export const CHECK_RETENTION_MS = 30 * 86_400_000

export type PairingState = 'invited' | 'active' | 'ended'

export interface Pairing {
  id: string
  courseId: string
  inviter: string
  invitee: string
  state: PairingState
  /** Last study activity by either side, for dormancy. */
  lastActiveAt: number
  endedBy?: string | null
}

export type PairingError =
  | { code: 'self' }
  | { code: 'limit'; max: number; who: string }
  | { code: 'already_paired' }
  | { code: 'not_invitee' }
  | { code: 'not_invited' }

const involves = (p: Pairing, user: string) => p.inviter === user || p.invitee === user

export function activePairings(pairings: Pairing[], user: string): Pairing[] {
  return pairings.filter((p) => p.state === 'active' && involves(p, user))
}

/** An invitation needs an explicit accept; being added pairs no one. */
export function invite(
  pairings: Pairing[],
  input: { id: string; courseId: string; inviter: string; invitee: string; now: number },
): { ok: true; pairing: Pairing } | { ok: false; error: PairingError } {
  if (input.inviter === input.invitee) return { ok: false, error: { code: 'self' } }
  const dup = pairings.some(
    (p) =>
      p.state !== 'ended' &&
      p.courseId === input.courseId &&
      involves(p, input.inviter) &&
      involves(p, input.invitee),
  )
  if (dup) return { ok: false, error: { code: 'already_paired' } }
  if (activePairings(pairings, input.inviter).length >= MAX_ACTIVE_PAIRINGS) {
    return { ok: false, error: { code: 'limit', max: MAX_ACTIVE_PAIRINGS, who: input.inviter } }
  }
  return {
    ok: true,
    pairing: {
      id: input.id,
      courseId: input.courseId,
      inviter: input.inviter,
      invitee: input.invitee,
      state: 'invited',
      lastActiveAt: input.now,
    },
  }
}

export function accept(
  pairings: Pairing[],
  pairingId: string,
  by: string,
  now: number,
): { ok: true; pairing: Pairing } | { ok: false; error: PairingError } {
  const p = pairings.find((x) => x.id === pairingId)
  if (!p || p.state !== 'invited') return { ok: false, error: { code: 'not_invited' } }
  if (p.invitee !== by) return { ok: false, error: { code: 'not_invitee' } }
  if (activePairings(pairings, by).length >= MAX_ACTIVE_PAIRINGS) {
    return { ok: false, error: { code: 'limit', max: MAX_ACTIVE_PAIRINGS, who: by } }
  }
  return { ok: true, pairing: { ...p, state: 'active', lastActiveAt: now } }
}

/** Either side ends it in one action. The other is told it ended, never why. */
export function end(p: Pairing, by: string): Pairing {
  if (!involves(p, by) || p.state === 'ended') return p
  return { ...p, state: 'ended', endedBy: by }
}

export function endNotice(): string {
  return 'Your study buddy ended the pairing.'
}

/** A pairing quiet for 30 days is dormant and stops sending nudges. Either side can revive it. */
export function isDormant(p: Pairing, now: number): boolean {
  return p.state === 'active' && now - p.lastActiveAt >= DORMANT_AFTER_MS
}

export function mayNudge(p: Pairing, now: number): boolean {
  return p.state === 'active' && !isDormant(p, now)
}

export function revive(p: Pairing, now: number): Pairing {
  return p.state === 'active' ? { ...p, lastActiveAt: now } : p
}

// ── What a buddy can see ─────────────────────────────────────────────────────

export interface BuddyShareSettings {
  courseName: boolean
  daysStudiedThisWeek: boolean
  itemsDoneThisWeek: boolean
  streak: boolean
}

export const DEFAULT_SHARE: BuddyShareSettings = {
  courseName: true,
  daysStudiedThisWeek: true,
  itemsDoneThisWeek: true,
  streak: true,
}

/** The allow list of fields a buddy view can ever carry. A test asserts this key set. */
export const BUDDY_VIEW_KEYS = [
  'courseName',
  'daysStudiedThisWeek',
  'itemsDoneThisWeek',
  'streak',
] as const

export interface BuddyViewSource extends Record<string, unknown> {
  courseName: string
  daysStudiedThisWeek: number
  itemsDoneThisWeek: number
  streak: number
}

export interface BuddyView {
  courseName?: string
  daysStudiedThisWeek?: number
  itemsDoneThisWeek?: number
  streak?: number
  /** True when some figures are hidden, without saying which. */
  someHidden: boolean
}

/**
 * Projects the buddy view from an allow list. Any other field on the source is dropped, even a
 * card text or a note, and a hidden switch removes its figure. Only "some hidden" is shown.
 */
export function buddyView(
  source: BuddyViewSource,
  settings: BuddyShareSettings,
  pairing: Pairing,
): BuddyView | null {
  if (pairing.state !== 'active') return null
  const out: BuddyView = { someHidden: false }
  for (const key of BUDDY_VIEW_KEYS) {
    if (settings[key]) {
      ;(out as unknown as Record<string, unknown>)[key] = source[key]
    } else {
      out.someHidden = true
    }
  }
  return out
}

// ── Peer check ───────────────────────────────────────────────────────────────

export const PEER_VERDICTS = ['looks_right', 'missing_something', 'unclear', 'cannot_tell'] as const
export type PeerVerdict = (typeof PEER_VERDICTS)[number]

export interface PeerCheck {
  id: string
  pairingId: string
  text: string
  createdAt: number
  verdict: PeerVerdict | null
  comment: string | null
  closedAt: number | null
}

export type PeerCheckError =
  | { code: 'empty' }
  | { code: 'too_long'; max: number }
  | { code: 'open_limit'; max: number }
  | { code: 'unsafe' }
  | { code: 'not_active' }

export function sendPeerCheck(
  pairing: Pairing,
  existing: PeerCheck[],
  input: { id: string; text: string },
  filter: (t: string) => { isClean: boolean },
  now: number,
): { ok: true; check: PeerCheck } | { ok: false; error: PeerCheckError } {
  if (pairing.state !== 'active') return { ok: false, error: { code: 'not_active' } }
  if (input.text.trim().length === 0) return { ok: false, error: { code: 'empty' } }
  if ([...input.text].length > PEER_CHECK_TEXT_MAX) {
    return { ok: false, error: { code: 'too_long', max: PEER_CHECK_TEXT_MAX } }
  }
  const open = existing.filter(
    (c) => c.pairingId === pairing.id && c.closedAt === null && !checkExpired(c, now),
  )
  if (open.length >= MAX_OPEN_CHECKS_PER_PAIRING) {
    return { ok: false, error: { code: 'open_limit', max: MAX_OPEN_CHECKS_PER_PAIRING } }
  }
  if (!filter(input.text).isClean) return { ok: false, error: { code: 'unsafe' } }
  return {
    ok: true,
    check: {
      id: input.id,
      pairingId: pairing.id,
      text: input.text,
      createdAt: now,
      verdict: null,
      comment: null,
      closedAt: null,
    },
  }
}

export function checkExpired(c: PeerCheck, now: number): boolean {
  return c.closedAt === null && now - c.createdAt >= PEER_CHECK_EXPIRES_MS
}

/** One comment and one stated verdict from the fixed list. Nothing in the deck changes. */
export function replyToCheck(
  c: PeerCheck,
  input: { verdict: string; comment: string },
  now: number,
):
  | { ok: true; check: PeerCheck }
  | { ok: false; error: 'bad_verdict' | 'comment_too_long' | 'closed' | 'expired' } {
  if (c.closedAt !== null) return { ok: false, error: 'closed' }
  if (checkExpired(c, now)) return { ok: false, error: 'expired' }
  if (!(PEER_VERDICTS as readonly string[]).includes(input.verdict))
    return { ok: false, error: 'bad_verdict' }
  if ([...input.comment].length > PEER_CHECK_COMMENT_MAX)
    return { ok: false, error: 'comment_too_long' }
  return {
    ok: true,
    check: { ...c, verdict: input.verdict as PeerVerdict, comment: input.comment, closedAt: now },
  }
}

/** A closed check is deleted 30 days after it closes. */
export function checkDeletable(c: PeerCheck, now: number): boolean {
  return c.closedAt !== null && now - c.closedAt >= CHECK_RETENTION_MS
}
