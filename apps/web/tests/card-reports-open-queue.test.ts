/**
 * The publisher's report queue reads open reports, and only open reports (spec 10.108 RCE-001.2).
 *
 * The table keeps every report ever filed, resolved ones included. The queue drops resolved rows
 * anyway, so the filter belongs in SQL where the (channel_id, state) index can carry it, and this
 * test holds the behaviour that filter must not change: a resolved report never appears, and the
 * counts and kinds per card are the open ones.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { cardReports, getDb } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-open-reports-')), 't.db')

let R: typeof import('@/server/handlers/channels/[id]/reports/route')
let owner: TestOwner

const ctxFor = (id: string) => ({ params: Promise.resolve({ id }) })

beforeAll(async () => {
  owner = await makeTestOwner()
  R = await import('@/server/handlers/channels/[id]/reports/route')
  const now = new Date().toISOString()
  const rows: (typeof cardReports.$inferInsert)[] = []
  // 50 cards, two open reports each, and 4,900 resolved ones that must never be read as work.
  for (let i = 0; i < 5000; i++) {
    const open = i < 100
    rows.push({
      id: `r-${i}`,
      channelId: 'chan-open',
      sourceKey: `card-${i % 50}`,
      reporterUserId: 'u',
      kind: open ? (i % 100 < 50 ? 'typo' : 'unclear') : 'typo',
      note: null,
      state: open ? 'open' : 'resolved',
      createdAt: now,
      resolvedAt: open ? null : now,
    })
  }
  for (let i = 0; i < rows.length; i += 500)
    getDb()
      .insert(cardReports)
      .values(rows.slice(i, i + 500))
      .run()
  // A resolved report on another channel, to keep the channel filter honest too.
  getDb()
    .insert(cardReports)
    .values({
      id: 'other-1',
      channelId: 'chan-other',
      sourceKey: 'card-9',
      reporterUserId: 'u',
      kind: 'typo',
      note: null,
      state: 'open',
      createdAt: now,
      resolvedAt: null,
    })
    .run()
})

describe('the publisher queue', () => {
  it('carries open reports only, grouped by card', async () => {
    const res = await R.GET(owner.request('/api/channels/chan-open/reports'), ctxFor('chan-open'))
    const body = (await res.json()) as {
      groups: { sourceKey: string; count: number; kinds: string[] }[]
    }
    expect(body.groups).toHaveLength(50)
    for (const group of body.groups) {
      expect(group.count).toBe(2)
      expect(group.kinds.sort()).toEqual(['typo', 'unclear'])
    }
    expect(body.groups.every((g) => g.count === 2)).toBe(true)
  })

  it('never reads another channel\u2019s reports', async () => {
    const res = await R.GET(owner.request('/api/channels/chan-other/reports'), ctxFor('chan-other'))
    const body = (await res.json()) as { groups: { sourceKey: string; count: number }[] }
    expect(body.groups).toHaveLength(1)
    expect(body.groups[0]!.count).toBe(1)
  })
})
