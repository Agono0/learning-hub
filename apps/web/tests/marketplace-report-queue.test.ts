/**
 * The marketplace review queue (MKT-202, MKT-205).
 *
 * Two halves: the queue the handler builds from stored reports and decisions, and the panel that
 * renders it. The panel test reads the markup, because the hole being fixed is that reports arrived
 * at a route with nothing on the other end.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n'
import {
  ReportQueueView,
  type QueueEntry,
} from '@/components/marketplace/ReportQueuePanel'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-report-queue-')), 'q.db')

type Reports = typeof import('../src/server/handlers/marketplace/reports/route')
type Moderate = typeof import('../src/server/handlers/marketplace/moderate/route')
let reports: Reports
let moderate: Moderate
let db: typeof import('@learning-hub/db')

const authed = (body: unknown, path = 'http://localhost/api/marketplace/reports') =>
  new Request(path, {
    method: 'POST',
    headers: { ...ownerHeaders(), 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

const get = () =>
  new Request('http://localhost/api/marketplace/reports', {
    method: 'GET',
    headers: ownerHeaders(),
  })

/**
 * Seed a report from its own reporter key. The route takes the reporter from the session, so one
 * key cannot report an item twice; five independent reporters have to be written at this level.
 */
const seed = (itemId: string, n: number, engaged = true, reason = 'offensive', note?: string) =>
  db.addReport({
    reportId: `r-${itemId}-${n}`,
    itemId,
    reporterKey: `key-${itemId}-${n}`,
    reason,
    note,
    engaged,
  })

beforeAll(async () => {
  reports = await import('../src/server/handlers/marketplace/reports/route')
  moderate = await import('../src/server/handlers/marketplace/moderate/route')
  db = await import('@learning-hub/db')
})

describe('GET /api/marketplace/reports', () => {
  it('is empty before anything is reported', async () => {
    const res = await reports.GET(get())
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.items).toEqual([])
    expect(body.autoHideThreshold).toBe(5)
  })

  it('accepts one report per key and refuses the same key twice', async () => {
    const first = await reports.POST(authed({ reportId: 'r-one', itemId: 'item-dup', reason: 'offensive' }))
    expect(first.status).toBe(200)
    const again = await reports.POST(
      authed({ reportId: 'r-two', itemId: 'item-dup', reason: 'offensive' }),
    )
    expect(again.status).toBe(409)
    const body = await (await reports.GET(get())).json()
    const entry = body.items.find((row: QueueEntry) => row.itemId === 'item-dup')
    expect(entry.reportCount).toBe(1)
  })

  it('groups reports by item, counts the engaged reporters, and never sends reporter keys', async () => {
    seed('item-a', 1)
    seed('item-a', 2)
    seed('item-a', 3, false)
    const body = await (await reports.GET(get())).json()
    const entry = body.items.find((row: QueueEntry) => row.itemId === 'item-a')
    expect(entry.itemId).toBe('item-a')
    expect(entry.reportCount).toBe(3)
    expect(entry.engagedCount).toBe(2)
    expect(entry.autoHide).toBe(false)
    expect(entry.open).toBe(true)
    expect(JSON.stringify(body)).not.toContain('reporterKey')
    expect(JSON.stringify(body)).not.toContain('key-item-a')
  })

  it('auto-hides at five independent engaged reporters', async () => {
    for (let n = 1; n <= 5; n += 1) seed('item-b', n)
    const body = await (await reports.GET(get())).json()
    const entry = body.items.find((row: QueueEntry) => row.itemId === 'item-b')
    expect(entry).toMatchObject({ reportCount: 5, engagedCount: 5, autoHide: true })
  })

  it('does not auto-hide on five reporters who never engaged with the item', async () => {
    for (let n = 1; n <= 5; n += 1) seed('item-f', n, false)
    const body = await (await reports.GET(get())).json()
    const entry = body.items.find((row: QueueEntry) => row.itemId === 'item-f')
    expect(entry).toMatchObject({ reportCount: 5, engagedCount: 0, autoHide: false })
  })

  it('keeps the note for the reviewer', async () => {
    seed('item-c', 1, true, 'other', 'a note that explains the problem')
    const body = await (await reports.GET(get())).json()
    const entry = body.items.find((row: QueueEntry) => row.itemId === 'item-c')
    expect(entry.notes).toEqual([{ reason: 'other', note: 'a note that explains the problem' }])
  })

  it('closes an entry once a decision is newer than the newest report', async () => {
    seed('item-d', 1)
    const decided = await moderate.POST(
      authed(
        {
          actionId: 'a-item-d-hide',
          itemId: 'item-d',
          action: 'hide',
          reason: 'offensive',
          note: 'hidden while it is reviewed',
        },
        'http://localhost/api/marketplace/moderate',
      ),
    )
    expect(decided.status).toBe(200)
    const body = await (await reports.GET(get())).json()
    const entry = body.items.find((row: QueueEntry) => row.itemId === 'item-d')
    expect(entry.open).toBe(false)
    expect(entry.lastDecision).toMatchObject({ action: 'hide', reason: 'offensive' })
  })

  it('orders open items before decided ones', async () => {
    seed('item-e', 1)
    const body = await (await reports.GET(get())).json()
    const openIndex = body.items.findIndex((row: QueueEntry) => row.open)
    const decidedIndex = body.items.findIndex((row: QueueEntry) => !row.open)
    expect(openIndex).toBeGreaterThanOrEqual(0)
    expect(decidedIndex).toBeGreaterThanOrEqual(0)
    expect(openIndex).toBeLessThan(decidedIndex)
  })
})

const { t } = createTranslator('en') as {
  t: (key: string, params?: Record<string, string | number>) => string
}

const entry = (over: Partial<QueueEntry> = {}): QueueEntry => ({
  itemId: 'sage-calm',
  reportCount: 3,
  engagedCount: 2,
  autoHide: false,
  oldestAt: Date.now() - 2 * 24 * 60 * 60 * 1000,
  reasons: [
    { reason: 'offensive', count: 2 },
    { reason: 'misleading', count: 1 },
  ],
  notes: [],
  lastDecision: null,
  open: true,
  ...over,
})

const render = (items: QueueEntry[]) =>
  renderToStaticMarkup(
    React.createElement(ReportQueueView, {
      t,
      items,
      threshold: 5,
      now: Date.now(),
      onDecide: () => {},
    }),
  )

describe('the review queue panel', () => {
  it('says so when nothing is waiting', () => {
    expect(render([])).toContain('No reports are waiting.')
  })

  it('shows the item, its counts and its reasons', () => {
    const html = render([entry()])
    expect(html).toContain('sage-calm')
    expect(html).toContain('3 reports')
    expect(html).toContain('2 of 5 engaged')
    expect(html).toContain('Offensive content x2')
    expect(html).toContain('Misleading x1')
    expect(html).toContain('oldest 2 days')
  })

  it('says when the threshold hid the item, and what was decided last', () => {
    const hidden = render([entry({ autoHide: true, engagedCount: 5 })])
    expect(hidden).toContain('Hidden automatically by the engaged-report threshold.')
    const decided = render([
      entry({
        open: false,
        lastDecision: { action: 'hide', reviewer: 'teacher', reason: 'offensive', at: Date.now() },
      }),
    ])
    expect(decided).toContain('Last decision: Hide by teacher.')
  })

  it('offers every decision, including a takedown', () => {
    const html = render([entry()])
    for (const label of ['Hide', 'Restore', 'Remove', 'Takedown']) {
      expect(html).toContain(label)
    }
  })
})
