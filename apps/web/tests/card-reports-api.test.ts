/**
 * Reporting a shared card's error (spec 10.108 RCE-001): a report files against the upstream card,
 * the publisher's queue groups by card, dismissal is silent, and nothing of the subscriber's own copy
 * travels with the report.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-card-reports-')), 't.db')

const ORIGIN = 'http://localhost:3000'

let R: typeof import('@/server/handlers/channels/[id]/reports/route')
let D: typeof import('@/server/handlers/reports/[id]/dismiss/route')
let owner: TestOwner

const ctxFor = (id: string) => ({ params: Promise.resolve({ id }) })

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  R = await import('@/server/handlers/channels/[id]/reports/route')
  D = await import('@/server/handlers/reports/[id]/dismiss/route')
})

const file = (body: unknown, channel = 'chan-1') =>
  R.POST(
    owner.request(`/api/channels/${channel}/reports`, { method: 'POST', json: body }),
    ctxFor(channel),
  )

describe('/api/channels/:id/reports', () => {
  it('files a report against the upstream card only (RCE-001.1)', async () => {
    const res = await file({
      sourceKey: 'card-a',
      kind: 'wrongAnswer',
      note: 'the answer is wrong',
    })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { report: Record<string, unknown> }
    expect(body.report.sourceKey).toBe('card-a')
    expect(body.report.state).toBe('open')
    // Nothing about the subscriber's copy travels with the report.
    expect(Object.keys(body.report)).not.toContain('content')
    expect(Object.keys(body.report)).not.toContain('due')
  })

  it('groups the publisher queue by card with counts (RCE-001.2)', async () => {
    await file({ sourceKey: 'card-a', kind: 'typo' })
    await file({ sourceKey: 'card-b', kind: 'unclear' })
    const res = await R.GET(
      owner.request('/api/channels/chan-1/reports', { method: 'GET' }),
      ctxFor('chan-1'),
    )
    const body = (await res.json()) as { groups: { sourceKey: string; count: number }[] }
    expect(body.groups[0]).toMatchObject({ sourceKey: 'card-a', count: 2 })
  })

  it('dismisses silently and leaves the card out of the open queue (RCE-001.5)', async () => {
    const filed = (await (
      await file({ sourceKey: 'card-c', kind: 'other', note: 'the example is confusing' })
    ).json()) as {
      report: { id: string }
    }
    const res = await D.POST(
      owner.request(`/api/reports/${filed.report.id}/dismiss`, { method: 'POST', json: {} }),
      ctxFor(String(filed.report.id)),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { notified: boolean }
    expect(body.notified).toBe(false)
    const queue = (await (
      await R.GET(
        owner.request('/api/channels/chan-1/reports', { method: 'GET' }),
        ctxFor('chan-1'),
      )
    ).json()) as { groups: { sourceKey: string }[] }
    expect(queue.groups.map((group) => group.sourceKey)).not.toContain('card-c')
  })
})

describe('the publisher queue is one page, not the whole channel', () => {
  const queue = async (query = '') =>
    (await (
      await R.GET(
        owner.request(`/api/channels/chan-1/reports${query}`, { method: 'GET' }),
        ctxFor('chan-1'),
      )
    ).json()) as {
      groups: { sourceKey: string; count: number; reports: { id: string }[] }[]
      total: number
      reportTotal: number
      limit: number
      offset: number
    }

  it('states the channel totals beside the page it returned', async () => {
    const all = await queue()
    const page = await queue('?limit=1')
    // One card on the page, every card on the channel: `total` is the channel's.
    expect(page.groups).toHaveLength(1)
    expect(page.total).toBe(all.total)
    expect(page.total).toBeGreaterThan(1)
    // `reportTotal` counts open reports, which is more than the one card on this page carries.
    expect(page.reportTotal).toBe(all.reportTotal)
    expect(page.reportTotal).toBeGreaterThan(1)
    expect(page.limit).toBe(1)
    expect(page.offset).toBe(0)
  })

  it('walks to the next page without repeating a card', async () => {
    const first = await queue('?limit=1&offset=0')
    const second = await queue('?limit=1&offset=1')
    const keys = (page: { groups: { sourceKey: string }[] }) =>
      page.groups.map((group) => group.sourceKey)
    expect(second.offset).toBe(1)
    expect(second.total).toBe(first.total)
    expect(keys(first)).toHaveLength(1)
    expect(keys(second)).toHaveLength(1)
    // The second page is a different card, not the first one again.
    expect(keys(second)[0]).not.toBe(keys(first)[0])
  })

  it('clamps a page size the caller makes up', async () => {
    const page = await queue('?limit=9999')
    expect(page.limit).toBe(200)
  })
})
