/**
 * Card reports on the share channel (spec 10.108 RCE-001, RCE-002), through the web handler.
 *
 * The point of this file is the identity rule: the reporter is the authenticated principal and a
 * body field cannot stand in for it. The guard existing in the handler proves nothing on its own;
 * this is what proves it, by sending a different reporter in the body and reading back the row.
 */
import { type Body } from './helpers/json'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-sc-reports-')), 'r.db')

vi.mock('@/lib/auth', () => ({
  requirePrincipal: () => ({ actorId: 'principal-a', via: 'session', workspaceId: null }),
}))

type Handler = { POST: (req: Request) => Promise<Response> }
let route: Handler
let dbm: typeof import('@learning-hub/db')

async function post(body: unknown): Promise<{ status: number; json: Body }> {
  const res = await route.POST(
    new Request('http://localhost/api/share-channels', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )
  return { status: res.status, json: await res.json() }
}

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  route = await import('../src/server/handlers/share-channels/route')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
})

beforeEach(() => {
  dbm.getDb().delete(dbm.cardReports).run()
})

describe('report-file', () => {
  it('files a report as the principal, not as anyone the body names', async () => {
    const { status, json } = await post({
      action: 'report-file',
      channelId: 'ch-r',
      sourceKey: 'deck/card-1',
      kind: 'typo',
      reporterUserId: 'somebody-else',
    })
    expect(status).toBe(201)
    expect(json.ok).toBe(true)
    const rows = dbm.listCardReports('ch-r')
    expect(rows).toHaveLength(1)
    expect(rows[0]?.reporterUserId).toBe('principal-a')
    expect(rows[0]?.kind).toBe('typo')
  })

  it('refuses other with no line of text', async () => {
    const { status, json } = await post({
      action: 'report-file',
      channelId: 'ch-r',
      sourceKey: 'deck/card-1',
      kind: 'other',
    })
    expect(status).toBe(422)
    expect(json.ok).toBe(false)
  })

  it('refuses a kind outside the set at the schema', async () => {
    const { status } = await post({
      action: 'report-file',
      channelId: 'ch-r',
      sourceKey: 'deck/card-1',
      kind: 'rant',
    })
    expect(status).toBeGreaterThanOrEqual(400)
  })
})

describe('the two views', () => {
  it('shows the publisher counts without reporters, and the subscriber only their own', async () => {
    await post({ action: 'report-file', channelId: 'ch-r', sourceKey: 'deck/card-1', kind: 'typo' })
    await post({
      action: 'report-file',
      channelId: 'ch-r',
      sourceKey: 'deck/card-1',
      kind: 'unclear',
    })

    const queue = await post({ action: 'report-queue', channelId: 'ch-r' })
    expect(queue.json.queue).toHaveLength(1)
    expect(queue.json.queue[0].count).toBe(2)
    expect('reporterUserId' in queue.json.queue[0].reports[0]).toBe(false)

    const mine = await post({ action: 'report-mine', channelId: 'ch-r' })
    expect(mine.json.reports).toHaveLength(2)
  })
})

describe('report-dismiss', () => {
  it('dismisses an open report and empties the queue', async () => {
    const filed = await post({
      action: 'report-file',
      channelId: 'ch-r',
      sourceKey: 'deck/card-1',
      kind: 'typo',
    })
    const dismissed = await post({ action: 'report-dismiss', reportId: filed.json.report.id })
    expect(dismissed.json.dismissed).toBe(true)
    const queue = await post({ action: 'report-queue', channelId: 'ch-r' })
    expect(queue.json.queue).toEqual([])
  })
})
