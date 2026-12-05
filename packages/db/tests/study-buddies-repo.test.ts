import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  acceptBuddy,
  buddyPairings,
  buddyPeerChecks,
  buddyShare,
  endBuddy,
  getShareSettings,
  initDb,
  inviteBuddy,
  listBuddyChecks,
  listBuddyPairings,
  purgeBuddyChecks,
  replyBuddyCheck,
  sendBuddyCheck,
  setDb,
  setShareSettings,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-buddy-')), 'b.db') })
  setDb(db)
})
beforeEach(() => {
  db.delete(buddyPeerChecks).run()
  db.delete(buddyShare).run()
  db.delete(buddyPairings).run()
})

const pair = () => {
  inviteBuddy({ id: 'p1', courseId: 'c1', inviter: 'ann', invitee: 'bob', now: 0 })
  acceptBuddy('p1', 'bob', 1)
}

describe('pairing', () => {
  it('needs an accept and shows an incoming invite only to the invitee', () => {
    inviteBuddy({ id: 'p1', courseId: 'c1', inviter: 'ann', invitee: 'bob', now: 0 })
    expect(listBuddyPairings('bob')[0]).toMatchObject({
      incoming: true,
      buddy: 'ann',
      state: 'invited',
    })
    expect(listBuddyPairings('ann')[0]).toMatchObject({ incoming: false, buddy: 'bob' })
    expect(acceptBuddy('p1', 'ann', 1)).toEqual({ ok: false, error: { code: 'not_invitee' } })
    expect(acceptBuddy('p1', 'bob', 1).ok).toBe(true)
  })
  it('ends for both in one action and hides it from both lists', () => {
    pair()
    expect(endBuddy('p1', 'bob')).toBe(true)
    expect(endBuddy('p1', 'bob')).toBe(false)
    expect(listBuddyPairings('ann')).toEqual([])
    expect(endBuddy('p1', 'stranger')).toBe(false)
  })
})

describe('share settings', () => {
  it('defaults to all shown and stores a switch per person', () => {
    pair()
    expect(getShareSettings('p1', 'ann')).toMatchObject({ streak: true })
    const s = { ...getShareSettings('p1', 'ann'), streak: false }
    expect(setShareSettings('p1', 'ann', s)).toBe(true)
    expect(getShareSettings('p1', 'ann').streak).toBe(false)
    expect(getShareSettings('p1', 'bob').streak).toBe(true)
    expect(setShareSettings('p1', 'stranger', s)).toBe(false)
  })
})

describe('peer checks', () => {
  it('sends, is answered only by the buddy with a fixed verdict, then purges after 30 days', () => {
    pair()
    expect(
      sendBuddyCheck({ id: 'k1', pairingId: 'p1', sender: 'ann', text: 'my answer', now: 10 }).ok,
    ).toBe(true)
    expect(
      replyBuddyCheck({ id: 'k1', by: 'ann', verdict: 'looks_right', comment: '', now: 11 }),
    ).toEqual({
      ok: false,
      error: 'not_found',
    })
    expect(replyBuddyCheck({ id: 'k1', by: 'bob', verdict: 'nope', comment: '', now: 11 }).ok).toBe(
      false,
    )
    expect(
      replyBuddyCheck({ id: 'k1', by: 'bob', verdict: 'unclear', comment: 'hm', now: 11 }).ok,
    ).toBe(true)
    const list = listBuddyChecks('p1', 'ann')!
    expect(list[0]).toMatchObject({ mine: true, verdict: 'unclear', comment: 'hm' })
    expect(listBuddyChecks('p1', 'stranger')).toBeNull()
    expect(purgeBuddyChecks(11 + 30 * 86_400_000 - 1)).toBe(0)
    expect(purgeBuddyChecks(11 + 30 * 86_400_000)).toBe(1)
  })
  it('refuses a check on an ended pairing', () => {
    pair()
    endBuddy('p1', 'ann')
    expect(
      sendBuddyCheck({ id: 'k', pairingId: 'p1', sender: 'ann', text: 'x', now: 0 }),
    ).toMatchObject({
      ok: false,
      error: { code: 'not_active' },
    })
  })
})
