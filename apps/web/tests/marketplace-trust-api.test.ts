/**
 * /api/marketplace/reports and /api/marketplace/moderate against an isolated temp database
 * (spec 07.03 MKT-202 and MKT-205). The reporter and the reviewer come from the session, never from
 * the payload, and the refusals carry a code and the field at fault.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-trust-api-')), 'api.db')

let reports: typeof import('@/server/handlers/marketplace/reports/route')
let moderate: typeof import('@/server/handlers/marketplace/moderate/route')
let moderators: typeof import('@/server/handlers/marketplace/moderators/route')
let owner: TestOwner

beforeAll(async () => {
  const dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
  reports = await import('@/server/handlers/marketplace/reports/route')
  moderate = await import('@/server/handlers/marketplace/moderate/route')
  owner = await makeTestOwner()
  moderators = await import('@/server/handlers/marketplace/moderators/route')
})

/**
 * Moderation is allowlist-only (spec 07.03 MKT-202, workspace rule 11): a signed-in owner is not a
 * moderator, which is why the two tests below got 403 the moment the allowlist landed. The grant
 * goes through the owner route rather than SQL, so this file exercises the same path a real first
 * moderator takes.
 */
async function grantModerator(): Promise<void> {
  const res = await moderators.POST(
    owner.request('/api/marketplace/moderators', {
      method: 'POST',
      json: { userKey: owner.actorId, note: 'trust api suite' },
    }),
  )
  expect(res.status).toBe(200)
}

const report = (over: Record<string, unknown> = {}) => ({
  reportId: 'r-1',
  itemId: 'item-1',
  reason: 'stolen_design',
  engaged: true,
  ...over,
})

describe('identity', () => {
  it('does not answer a report without a session', async () => {
    const anonymous = new Request('http://localhost:3000/api/marketplace/reports', {
      method: 'POST',
      headers: { host: 'localhost:3000', 'content-type': 'application/json' },
      body: JSON.stringify(report()),
    })
    let status = 401
    try {
      status = (await reports.POST(anonymous)).status
    } catch {
      status = 401
    }
    expect(status).not.toBe(200)
  })
})

describe('reporting (MKT-202)', () => {
  it('records a report for the session owner', async () => {
    const res = await reports.POST(
      owner.request('/api/marketplace/reports', { method: 'POST', json: report() }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { report: Record<string, unknown> }
    expect(body.report).toMatchObject({ itemId: 'item-1', reporterKey: owner.actorId, engaged: 1 })
  })

  it('refuses a second report from the same key with 409 and a code', async () => {
    const res = await reports.POST(
      owner.request('/api/marketplace/reports', {
        method: 'POST',
        json: report({ reportId: 'r-2' }),
      }),
    )
    expect(res.status).toBe(409)
    expect(await res.json()).toMatchObject({ code: 'duplicate' })
  })

  it('needs a note for "other", naming the field', async () => {
    const res = await reports.POST(
      owner.request('/api/marketplace/reports', {
        method: 'POST',
        json: report({ reportId: 'r-3', itemId: 'item-2', reason: 'other' }),
      }),
    )
    expect(res.status).toBe(400)
    expect(await res.json()).toMatchObject({ code: 'note_required', path: 'note' })
  })

  it('refuses a reason outside the fixed list at the schema', async () => {
    const res = await reports.POST(
      owner.request('/api/marketplace/reports', {
        method: 'POST',
        json: report({ reportId: 'r-4', itemId: 'item-3', reason: 'spam' }),
      }),
    )
    expect(res.status).toBeGreaterThanOrEqual(400)
    expect(res.status).toBeLessThan(500)
  })
})

describe('moderating (MKT-202, MKT-205)', () => {
  beforeAll(grantModerator)

  it('records a hide with the session actor as reviewer', async () => {
    const res = await moderate.POST(
      owner.request('/api/marketplace/moderate', {
        method: 'POST',
        json: { actionId: 'a-1', itemId: 'item-1', action: 'hide', note: 'pending review' },
      }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { action: Record<string, unknown> }
    expect(body.action).toMatchObject({ actionId: 'a-1', action: 'hide', reviewer: owner.actorId })
  })

  it('needs a policy reason and a twenty character note for a takedown', async () => {
    const missingReason = await moderate.POST(
      owner.request('/api/marketplace/moderate', {
        method: 'POST',
        json: { actionId: 'a-2', itemId: 'item-1', action: 'takedown', note: 'x'.repeat(30) },
      }),
    )
    expect(missingReason.status).toBe(400)
    expect(await missingReason.json()).toMatchObject({ code: 'reason_required', path: 'reason' })

    const shortNote = await moderate.POST(
      owner.request('/api/marketplace/moderate', {
        method: 'POST',
        json: {
          actionId: 'a-3',
          itemId: 'item-1',
          action: 'takedown',
          reason: 'copyright',
          note: 'x',
        },
      }),
    )
    expect(shortNote.status).toBe(400)
    expect(await shortNote.json()).toMatchObject({ code: 'note_too_short', path: 'note' })

    const ok = await moderate.POST(
      owner.request('/api/marketplace/moderate', {
        method: 'POST',
        json: {
          actionId: 'a-4',
          itemId: 'item-1',
          action: 'takedown',
          reason: 'copyright',
          note: 'x'.repeat(30),
        },
      }),
    )
    expect(ok.status).toBe(200)
  })
})
