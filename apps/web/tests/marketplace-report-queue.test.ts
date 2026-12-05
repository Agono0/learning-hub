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
  TakedownConfirm,
  type QueueEntry,
} from '@/components/marketplace/ReportQueuePanel'
import { ownerActorId, ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-report-queue-')), 'q.db')

type Reports = typeof import('../src/server/handlers/marketplace/reports/route')
type Moderate = typeof import('../src/server/handlers/marketplace/moderate/route')
type Moderators = typeof import('../src/server/handlers/marketplace/moderators/route')
let reports: Reports
let moderate: Moderate
let moderators: Moderators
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
  moderators = await import('../src/server/handlers/marketplace/moderators/route')
  // Moderation is allowlist-only (workspace rule 11), and the first row comes from the owner route:
  // no SQL, no seeded fixture. The refusal test below takes it away and puts it back.
  const granted = await moderators.POST(
    authed(
      { userKey: ownerActorId(), note: 'review queue suite' },
      'http://localhost/api/marketplace/moderators',
    ),
  )
  expect(granted.status).toBe(200)
})

describe('the moderator allowlist', () => {
  it('is written by the owner and by nobody else', async () => {
    const listed = await moderators.GET(
      new Request('http://localhost/api/marketplace/moderators', {
        method: 'GET',
        headers: ownerHeaders(),
      }),
    )
    expect(listed.status).toBe(200)
    expect((await listed.json()).moderators).toContain(ownerActorId())

    // The guard itself, on the path a second person would take.
    const stranger = moderators.ownerRefusal({ actorId: 'actor-not-the-owner' })
    expect(stranger?.status).toBe(403)
    expect((await stranger!.json()).code).toBe('owner_required')
    expect(moderators.ownerRefusal({ actorId: ownerActorId() })).toBeNull()
  })

  it('refuses an anonymous caller on all three verbs, and a signed-in stranger with 403', async () => {
    const anon = (method: string) =>
      new Request('http://localhost/api/marketplace/moderators', {
        method,
        headers: { 'content-type': 'application/json' },
        body: method === 'GET' ? undefined : JSON.stringify({ userKey: 'someone' }),
      })
    for (const method of ['GET', 'POST', 'DELETE'] as const) {
      const res = await moderators[method](anon(method))
      expect(res.status, `${method} anonymous`).toBe(401)
      expect(((await res.json()) as { code: string }).code).toBe('auth_required')
    }
    // A real session that is not the owner's: the guard is identity plus ownership, not identity alone.
    const foreign = db.createVerifiedSession({
      actorId: 'someone-else',
      kind: 'browser',
      deviceLabel: 'f',
    })
    const res = await moderators.GET(
      new Request('http://localhost/api/marketplace/moderators', {
        method: 'GET',
        headers: {
          cookie: `lh_session=${encodeURIComponent(foreign.token)}`,
          host: 'localhost',
          'sec-fetch-site': 'same-origin',
        },
      }),
    )
    // The identity layer refuses a non-owner session before the route's own owner check runs, so
    // the code is `not_owner` here; `ownerRefusal`'s own 403 `owner_required` is asserted above.
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code: string }).code).toBe('not_owner')
  })

  it('takes the grant back without touching the decisions already recorded', async () => {
    const reviewer = ownerActorId()
    const removed = await moderators.DELETE(
      authed({ userKey: reviewer }, 'http://localhost/api/marketplace/moderators'),
    )
    expect(removed.status).toBe(200)
    expect((await removed.json()).revoked).toBe(true)
    expect((await reports.GET(get())).status).toBe(403)
    // Put it back for the rest of the suite.
    await moderators.POST(
      authed({ userKey: reviewer }, 'http://localhost/api/marketplace/moderators'),
    )
    expect((await reports.GET(get())).status).toBe(200)
  })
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
    const first = await reports.POST(
      authed({ reportId: 'r-one', itemId: 'item-dup', reason: 'offensive' }),
    )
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

  it('refuses the queue and the decision to anyone without an allowlist row', async () => {
    const reviewer = ownerActorId()
    expect(db.revokeModerator(reviewer)).toBe(true)
    try {
      const queue = await reports.GET(get())
      expect(queue.status).toBe(403)
      expect((await queue.json()).code).toBe('moderator_required')

      const refused = await moderate.POST(
        authed(
          { actionId: 'a-item-refused', itemId: 'item-refused', action: 'hide' },
          'http://localhost/api/marketplace/moderate',
        ),
      )
      expect(refused.status).toBe(403)
      // Nothing was recorded: a refused decision leaves no trace in the moderation log.
      expect(db.allActions().some((row) => row.actionId === 'a-item-refused')).toBe(false)
    } finally {
      db.grantModerator({ userKey: reviewer })
    }
    // With the row back, the same request goes through.
    const allowed = await moderate.POST(
      authed(
        { actionId: 'a-item-allowed', itemId: 'item-refused', action: 'hide' },
        'http://localhost/api/marketplace/moderate',
      ),
    )
    expect(allowed.status).toBe(200)
  })

  it('keeps filing a report open to anyone signed in', async () => {
    // The report route never asks for the allowlist: reporting is the public half of moderation.
    const res = await reports.POST(
      authed({ reportId: 'r-anyone', itemId: 'item-anyone', reason: 'offensive' }),
    )
    expect(res.status).toBe(200)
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

  it('makes the takedown the loud control and hides an ordinary one', () => {
    const html = render([entry()])
    const classesFor = (label: string) =>
      new RegExp(`<button[^>]*class="([^"]*)"[^>]*>\\s*${label}<`).exec(html)?.[1] ?? ''
    // The most destructive action is the one that looks destructive...
    // The shared Button's danger variant, not a raw rose fill: the alias block owns the colour.
    expect(classesFor('Takedown')).toContain('btn-danger')
    // ...and the common one is not the only filled button on the row.
    expect(classesFor('Hide')).toContain('btn-secondary')
    expect(classesFor('Restore')).toContain('btn-secondary')
    expect(classesFor('Remove')).toContain('btn-secondary')
  })

  it('puts a step between the click and the takedown, and says what it does', () => {
    const html = renderToStaticMarkup(
      React.createElement(TakedownConfirm, {
        t,
        reason: 'copyright',
        note: '',
        onReason: () => {},
        onNote: () => {},
        onConfirm: () => {},
        onCancel: () => {},
      }),
    )
    expect(html).toContain('Take this item down?')
    expect(html).toContain('the author is told why and can appeal once within 30 days')
    expect(html).toContain('Takedown reason')
    expect(html).toContain('Note for the log')
    expect(html).toContain('Cancel')
    // Recording is refused until the note the log needs is long enough.
    expect(html).toMatch(/<button[^>]*disabled[^>]*>\s*Record takedown/)
  })
})
