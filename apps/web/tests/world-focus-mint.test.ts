/**
 * The focus mint takes a session id and derives everything else from the server's own record.
 *
 * `POST /api/world/verify/focus` used to take the plan, the elapsed seconds, the heartbeat count and the
 * completion flag from the request body, so every ceiling in the verification was a bound on the
 * caller's claim rather than on the session. It now reads `focus_sessions` - the row this install wrote
 * when the block started and closed, on the server's clock - and the request carries only the id.
 *
 * The first case below is the defect rather than the feature: a client that sends numbers contradicting
 * the row must be paid for the row. The rest are the refusals, each of which must also be recorded, and
 * the last one keeps a ledger written before links existed verifiable.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import { getDb } from '@learning-hub/db/client'
import { focusMintRefusals, focusSessions } from '@learning-hub/db/schema/08-addiction-helper'
import { makeTestMember, type TestMember } from './helpers/member-session'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'
import { LOCAL_LEARNER } from '@learning-hub/db/learner'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-focus-mint-')), 'f.db')
const SECRET = 'test-focus-ledger-secret'
process.env.FOCUS_LEDGER_SECRET = SECRET

const ORIGIN = 'http://localhost:3000'

type Modules = {
  focus: typeof import('../src/server/handlers/focus/route')
  mint: typeof import('../src/server/handlers/world/verify/focus/route')
  ledger: typeof import('../src/server/handlers/world/ledger/route')
  db: typeof import('@learning-hub/db')
}

let M: Modules
let owner: TestOwner
let member: TestMember
let memberKey: RestrictedKey

type MintBody = {
  ok: boolean
  valid: boolean
  coinsAwarded: number
  alreadyCredited: boolean
  balance: number
  reason?: string
}

beforeAll(async () => {
  owner = await makeTestOwner()
  member = await makeTestMember({ role: 'admin' })
  memberKey = mintRestrictedKey(member, {
    workspaceId: member.workspaceId,
    scopes: ['page:write'],
  })
  M = {
    focus: await import('../src/server/handlers/focus/route'),
    mint: await import('../src/server/handlers/world/verify/focus/route'),
    ledger: await import('../src/server/handlers/world/ledger/route'),
    db: await import('@learning-hub/db'),
  }
})

/** Start a block through the real route, so the row carries the actor the route resolved. */
async function startBlock(plannedMinutes = 25, who: TestOwner = owner): Promise<number> {
  const res = await M.focus.POST(who.request('/api/focus', { method: 'POST', json: { plannedMinutes } }))
  expect(res.status).toBe(201)
  const body = (await res.json()) as { session: { id: number } }
  return body.session.id
}

/** Close the block the way the server would: `startedAt` on its clock, `endedAt` now. */
function closeBlock(id: number, focusedMinutes: number, extra: Record<string, unknown> = {}): void {
  getDb()
    .update(focusSessions)
    .set({
      startedAt: new Date(Date.now() - focusedMinutes * 60_000).toISOString(),
      endedAt: new Date().toISOString(),
      completed: true,
      ...extra,
    })
    .where(eq(focusSessions.id, id))
    .run()
}

const mint = async (
  body: Record<string, unknown>,
  who?: { headers: Record<string, string> },
): Promise<{ status: number; body: MintBody }> => {
  const req = who
    ? new Request(`${ORIGIN}/api/world/verify/focus`, {
        method: 'POST',
        headers: { ...who.headers, 'content-type': 'application/json' },
        body: JSON.stringify(body),
      })
    : owner.request('/api/world/verify/focus', { method: 'POST', json: body })
  const res = await M.mint.POST(req)
  return { status: res.status, body: (await res.json()) as MintBody }
}

const refusals = () => getDb().select().from(focusMintRefusals).all()

describe('the mint derives the quantity from the session row', () => {
  it('pays for the recorded block, not for the numbers the client sends', async () => {
    const id = await startBlock(25)
    closeBlock(id, 25)
    const before = M.db.getCoinBalance(LOCAL_LEARNER)
    const res = await mint({
      sessionId: String(id),
      // The old contract, and every number in it contradicts the row: a 600 minute plan and ten hours
      // of elapsed time against a 25 minute block.
      plannedMinutes: 600,
      actualSeconds: 36_000,
      heartbeatsCount: 0,
      completedWithoutExit: true,
    })
    expect(res.status).toBe(200)
    expect(res.body.valid).toBe(true)
    // 25 minutes plus the standard-block bonus, which is what a 25 minute plan earns.
    expect(res.body.coinsAwarded).toBe(30)
    expect(res.body.balance).toBe(before + 30)
  })

  it('refuses a block that never ended, instead of paying the plan or paying zero', async () => {
    const id = await startBlock(25)
    const before = M.db.getCoinBalance(LOCAL_LEARNER)
    const res = await mint({ sessionId: String(id) })
    expect(res.status).toBe(409)
    expect(res.body.coinsAwarded).toBe(0)
    expect(M.db.getCoinBalance(LOCAL_LEARNER)).toBe(before)
    expect(refusals().some((r) => r.sessionId === String(id) && r.reason.includes('has not ended'))).toBe(true)
  })

  it('refuses a block recorded against another actor, and records it', async () => {
    const id = await startBlock(25, owner)
    closeBlock(id, 25)
    const res = await mint({ sessionId: String(id) }, memberKey)
    expect(res.status).toBe(403)
    expect(refusals().some((r) => r.sessionId === String(id) && r.actorId === member.actorId)).toBe(true)
  })

  it('refuses a block written before the actor column existed, because nobody can prove whose it was', async () => {
    const id = await startBlock(25)
    closeBlock(id, 25, { actorId: null })
    const res = await mint({ sessionId: String(id) })
    expect(res.status).toBe(403)
  })

  it('refuses a mint that names no session, so a block cannot be paid anonymously', async () => {
    const before = M.db.getCoinBalance(LOCAL_LEARNER)
    const res = await M.mint.POST(
      owner.request('/api/world/verify/focus', { method: 'POST', json: {} }),
    )
    expect(res.status).toBe(400)
    expect(M.db.getCoinBalance(LOCAL_LEARNER)).toBe(before)
  })

  it('pays a session once, and reports already credited on a replay', async () => {
    const id = await startBlock(25)
    closeBlock(id, 25)
    const first = await mint({ sessionId: String(id) })
    expect(first.body.alreadyCredited).toBe(false)
    const replay = await mint({ sessionId: String(id) })
    expect(replay.status).toBe(200)
    expect(replay.body.alreadyCredited).toBe(true)
    expect(replay.body.coinsAwarded).toBe(0)
    expect(replay.body.balance).toBe(first.body.balance)
  })

  it('refuses and records when there is no signing key, rather than falling back', async () => {
    const id = await startBlock(25)
    closeBlock(id, 25)
    const before = M.db.getCoinBalance(LOCAL_LEARNER)
    delete process.env.FOCUS_LEDGER_SECRET
    try {
      const res = await mint({ sessionId: String(id) })
      expect(res.status).toBe(503)
      expect(res.body.coinsAwarded).toBe(0)
      expect(M.db.getCoinBalance(LOCAL_LEARNER)).toBe(before)
      expect(refusals().some((r) => r.sessionId === String(id) && r.reason.includes('no signing key'))).toBe(true)
    } finally {
      process.env.FOCUS_LEDGER_SECRET = SECRET
    }
  })

  it('still verifies a ledger that was written before links existed', async () => {
    // A bare-hash row, exactly what every install has from before this change.
    M.db.recordCoinTransaction({
      userId: LOCAL_LEARNER,
      amount: 5,
      reason: 'welcome_bonus',
      referenceId: 'legacy-bare-hash',
    })
    const res = await M.ledger.GET(owner.request('/api/world/ledger'))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { chainValid: boolean; transactions: { signature: string }[] }
    expect(body.chainValid).toBe(true)
    // The chain above holds both kinds: bare-hash rows and the HMAC links the mint wrote.
    expect(body.transactions.some((t) => t.signature.startsWith('v2:'))).toBe(true)
    expect(body.transactions.some((t) => !t.signature.startsWith('v2:'))).toBe(true)
  })
})
