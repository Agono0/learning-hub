/**
 * Owner pairing and verified sessions against a real database (L5): one owner only, one-time
 * secrets, the global lockout, hashed tokens, and the resolver end to end.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  PAIRING_MAX_FAILURES,
  hashSessionToken,
  resolvePrincipal,
} from '@learning-hub/core/auth/index'
import {
  getOwnerActorId,
  initDb,
  issueDevicePairing,
  issuePairing,
  principalLookup,
  redeemPairing,
  type LearningHubDB,
} from '../src/index'
import { ownerIdentity, ownerPairingFailures, ownerPairings, userSessions } from '../src/schema'

let db: LearningHubDB
const NOW = Date.parse('2026-12-01T10:00:00.000Z')
const MIN = 60_000

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-owner-')), 'o.db') })
  db.delete(ownerIdentity).run()
  db.delete(ownerPairings).run()
  db.delete(ownerPairingFailures).run()
  db.delete(userSessions).run()
})

const redeem = (secret: string, now = NOW + MIN) =>
  redeemPairing({ secret, kind: 'browser', deviceLabel: 'Chrome' }, { db, now })

describe('issuePairing', () => {
  it('stores only the hash and refuses once an owner exists', () => {
    const p = issuePairing({ owner: { mode: 'fresh' }, issuedVia: 'cli' }, { db, now: NOW })
    const row = db.select().from(ownerPairings).get()!
    expect(JSON.stringify(row)).not.toContain(p.secret)
    expect(redeem(p.secret).ok).toBe(true)
    expect(() => issuePairing({ owner: { mode: 'fresh' }, issuedVia: 'cli' }, { db })).toThrow()
  })
})

describe('redeemPairing', () => {
  it('makes the owner and a session whose token is stored only as a hash', () => {
    const p = issuePairing({ owner: { mode: 'fresh' }, issuedVia: 'cli' }, { db, now: NOW })
    const r = redeem(p.secret)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.actorId).toMatch(/^owner_/)
    expect(getOwnerActorId({ db })).toBe(r.actorId)
    const s = db.select().from(userSessions).get()!
    expect(s.tokenHash).toBe(hashSessionToken(r.token))
    expect(JSON.stringify(s)).not.toContain(r.token)
  })

  it('adopts an existing actor id only when the issuer named it', () => {
    const p = issuePairing(
      { owner: { mode: 'adopt', actorId: 'local' }, issuedVia: 'cli' },
      { db, now: NOW },
    )
    const r = redeem(p.secret)
    expect(r.ok && r.actorId).toBe('local')
  })

  it('is single use: a second redemption of the same secret is refused', () => {
    const p = issuePairing({ owner: { mode: 'fresh' }, issuedVia: 'cli' }, { db, now: NOW })
    expect(redeem(p.secret).ok).toBe(true)
    const again = redeem(p.secret)
    expect(again.ok).toBe(false)
    expect(!again.ok && again.refusal).toBe('owner_exists')
    expect(db.select().from(ownerIdentity).all().length).toBe(1)
  })

  it('refuses an expired secret and a wrong one, and logs the failures', () => {
    const p = issuePairing({ owner: { mode: 'fresh' }, issuedVia: 'cli' }, { db, now: NOW })
    const late = redeem(p.secret, NOW + 11 * MIN)
    expect(!late.ok && late.refusal).toBe('expired')
    const wrong = redeem(`lhp_${'A'.repeat(43)}`)
    expect(!wrong.ok && wrong.refusal).toBe('unknown')
    expect(db.select().from(ownerPairingFailures).all().length).toBe(2)
    expect(getOwnerActorId({ db })).toBeNull()
  })

  it('locks globally after repeated failures, even for the right secret', () => {
    const p = issuePairing({ owner: { mode: 'fresh' }, issuedVia: 'cli' }, { db, now: NOW })
    for (let i = 0; i < PAIRING_MAX_FAILURES; i++) redeem(`lhp_${'B'.repeat(43)}`, NOW + MIN)
    const r = redeem(p.secret, NOW + 2 * MIN)
    expect(!r.ok && r.refusal).toBe('locked')
    expect(getOwnerActorId({ db })).toBeNull()
  })
})

describe('the resolver over real rows', () => {
  it('a redeemed session resolves; a revoked or foreign one does not', () => {
    const p = issuePairing({ owner: { mode: 'fresh' }, issuedVia: 'cli' }, { db, now: NOW })
    const r = redeem(p.secret)
    if (!r.ok) throw new Error('pairing failed')
    const lookup = principalLookup({ db })
    const ok = resolvePrincipal({ sessionToken: r.token }, lookup, NOW + 2 * MIN)
    expect(ok.ok && ok.principal.actorId).toBe(r.actorId)
    db.update(userSessions)
      .set({ revokedAt: new Date(NOW).toISOString() })
      .run()
    expect(resolvePrincipal({ sessionToken: r.token }, lookup, NOW + 3 * MIN)).toMatchObject({
      ok: false,
      refusal: 'session_revoked',
    })
  })

  it('a session row with no token hash can never authenticate', () => {
    expect(
      resolvePrincipal({ sessionToken: `lhs_${'C'.repeat(43)}` }, principalLookup({ db }), NOW),
    ).toMatchObject({ ok: false, refusal: 'session_unknown' })
  })

  it('in-process is refused until the owner is set up', () => {
    expect(resolvePrincipal({ inProcess: true }, principalLookup({ db }), NOW)).toMatchObject({
      ok: false,
      refusal: 'owner_uninitialized',
    })
  })
})

describe('device pairing (same owner only)', () => {
  it('needs an owner first', () => {
    expect(() => issueDevicePairing({ issuedVia: 'cli' }, { db })).toThrow(/pair an owner/)
  })
  it('opens a session for the same owner once, never a new owner', () => {
    const first = issuePairing({ owner: { mode: 'fresh' }, issuedVia: 'cli' }, { db })
    const r1 = redeemPairing({ secret: first.secret, kind: 'browser', deviceLabel: 'a' }, { db })
    if (!r1.ok) throw new Error('first pairing failed')
    const dev = issueDevicePairing({ issuedVia: 'cli' }, { db })
    const r2 = redeemPairing({ secret: dev.secret, kind: 'browser', deviceLabel: 'b' }, { db })
    expect(r2.ok && r2.actorId).toBe(r1.actorId)
    expect(r2.ok && r2.token).not.toBe(r1.token)
    const again = redeemPairing({ secret: dev.secret, kind: 'browser', deviceLabel: 'c' }, { db })
    expect(again.ok).toBe(false)
  })
  it('a wrong secret after the owner exists is refused and counts toward lockout', () => {
    const first = issuePairing({ owner: { mode: 'fresh' }, issuedVia: 'cli' }, { db })
    redeemPairing({ secret: first.secret, kind: 'browser', deviceLabel: 'a' }, { db })
    issueDevicePairing({ issuedVia: 'cli' }, { db })
    let last: { ok: boolean; refusal?: string } = { ok: true }
    for (let i = 0; i < 9; i++) {
      last = redeemPairing(
        { secret: 'lhp_' + 'A'.repeat(43), kind: 'browser', deviceLabel: 'x' },
        { db },
      )
    }
    expect(last.ok).toBe(false)
    expect((last as { refusal: string }).refusal).toBe('locked')
  })
})
