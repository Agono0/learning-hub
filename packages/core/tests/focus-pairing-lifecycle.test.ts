/** A pairing's life on the server (spec 08 file 36, AMB-3400/3402, F20). */
import { describe, expect, it } from 'vitest'
import {
  acceptInvite,
  endAt,
  expireIfStale,
  inviteExpiryMs,
  openPairing,
  planEnd,
  pollFrame,
} from '../src/focus/partner/lifecycle'
import { NEVER_SHARED, PAIRING_PAYLOAD_FIELDS } from '../src/focus/partner/privacy'
import { INVITE_EXPIRY_MINUTES, PAIRING_COUNTDOWN_SECONDS } from '../src/focus/partner/timing'

const NOW = 1_800_000_000_000

const open = () =>
  openPairing({
    id: 'p1',
    workspaceId: 'w1',
    invitedBy: 'ada',
    invited: 'grace',
    sharedWorkspace: true,
    invitedIsMember: true,
    nowMs: NOW,
  })

describe('opening a pairing', () => {
  it('invites a member of a shared workspace and starts nothing yet', () => {
    const row = open()
    expect('refused' in row).toBe(false)
    if ('refused' in row) return
    expect(row.status).toBe('invited')
    expect(row.confirmed).toEqual([])
    expect(row.startsAtMs).toBeNull()
  })

  it('refuses someone outside the workspace, through canPair rather than a rule of its own', () => {
    const refused = openPairing({
      id: 'p2',
      workspaceId: 'w1',
      invitedBy: 'ada',
      invited: 'mallory',
      sharedWorkspace: false,
      invitedIsMember: true,
      nowMs: NOW,
    })
    expect(refused).toEqual({ refused: 'the invited person is not a member of a workspace you share' })
  })

  it('refuses a person pairing with themselves', () => {
    const refused = openPairing({
      id: 'p3',
      workspaceId: 'w1',
      invitedBy: 'ada',
      invited: 'ada',
      sharedWorkspace: true,
      invitedIsMember: true,
      nowMs: NOW,
    })
    expect('refused' in refused).toBe(true)
  })
})

describe('both people confirm', () => {
  it('names the shared start instant on the second confirm, and the same number both times', () => {
    const row = open()
    if ('refused' in row) throw new Error('the fixture must open')
    const first = acceptInvite(row, 'ada', NOW + 1_000)
    expect(first.ok).toBe(true)
    if (!first.ok) return
    // One person ready is not a start: nothing is named yet, so neither device can count to it.
    expect(first.row.status).toBe('invited')
    expect(first.startsAtMs).toBeNull()

    const second = acceptInvite(first.row, 'grace', NOW + 2_000)
    expect(second.ok).toBe(true)
    if (!second.ok) return
    expect(second.row.status).toBe('running')
    expect(second.startsAtMs).toBe(NOW + 2_000 + PAIRING_COUNTDOWN_SECONDS * 1000)
    // The instant belongs to the pairing, not to whoever asks next.
    const again = acceptInvite(second.row, 'ada', NOW + 9_000)
    expect(again.ok && again.startsAtMs).toBe(second.startsAtMs)
  })

  it('refuses a third person, and refuses a pairing that already ended', () => {
    const row = open()
    if ('refused' in row) throw new Error('the fixture must open')
    expect(acceptInvite(row, 'mallory', NOW).ok).toBe(false)
    const ended = endAt(row, NOW + 500)
    expect(acceptInvite(ended, 'ada', NOW + 600)).toEqual({ ok: false, reason: 'already-finished' })
  })
})

describe('an invite nobody answered', () => {
  it('expires at the ten minutes the decision sets, and is marked rather than deleted', () => {
    const row = open()
    if ('refused' in row) throw new Error('the fixture must open')
    expect(inviteExpiryMs(row)).toBe(NOW + INVITE_EXPIRY_MINUTES * 60_000)
    const justBefore = NOW + INVITE_EXPIRY_MINUTES * 60_000 - 1
    expect(acceptInvite(row, 'grace', justBefore).ok).toBe(true)
    const after = NOW + INVITE_EXPIRY_MINUTES * 60_000
    expect(acceptInvite(row, 'grace', after)).toEqual({ ok: false, reason: 'expired' })
    const stale = expireIfStale(row, after)
    expect(stale.status).toBe('expired')
    // The row still exists and still says who was invited: the surface can say they did not answer.
    expect(stale.invited).toBe('grace')
  })
})

describe('what a poll answers', () => {
  it('is exactly the three fields the serializer owns, and nothing else', () => {
    const row = open()
    if ('refused' in row) throw new Error('the fixture must open')
    const frame = pollFrame(row, NOW)
    expect(Object.keys(frame).sort()).toEqual([...PAIRING_PAYLOAD_FIELDS].sort())
    // The tempting fourth field is named as forbidden by the module that owns the frame.
    expect(NEVER_SHARED).toContain('subject')
    expect(Object.keys(frame)).not.toContain('subject')
  })

  it('says running while running and ended once it is over', () => {
    const row = open()
    if ('refused' in row) throw new Error('the fixture must open')
    const first = acceptInvite(row, 'ada', NOW)
    if (!first.ok) throw new Error('first confirm must succeed')
    const second = acceptInvite(first.row, 'grace', NOW + 1_000)
    if (!second.ok) throw new Error('second confirm must succeed')
    const running = pollFrame(planEnd(second.row, 25), NOW + 2_000)
    expect(running.running).toBe(true)
    expect(running.plannedEndMs).toBe(second.startsAtMs! + 25 * 60_000)
    const ended = pollFrame(endAt(second.row, NOW + 3_000), NOW + 3_000)
    expect(ended.running).toBe(false)
    expect(ended.ended).toBe(true)
  })
})

describe('ending', () => {
  it('is idempotent: a second end keeps the first moment', () => {
    const row = open()
    if ('refused' in row) throw new Error('the fixture must open')
    const once = endAt(row, NOW + 1_000)
    const twice = endAt(once, NOW + 5_000)
    expect(twice.endedAtMs).toBe(NOW + 1_000)
  })
})
