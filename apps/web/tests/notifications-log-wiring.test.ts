/**
 * The delivery record and the counts view are wired into the ledger route, not
 * offered as a contract for a future screen: a POST answers with the reason it
 * recorded and the words for both languages, and a GET answers with the counts
 * the delivery promise depends on, small numbers staying numbers.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { OwnerRequest as Request } from './helpers/principal'

const dir = mkdtempSync(join(tmpdir(), 'lh-notif-wiring-'))
process.env.LEARNING_HUB_DB = join(dir, 'test.sqlite')

let logH: typeof import('@/server/handlers/notifications/log/route')

beforeAll(async () => {
  logH = await import('@/server/handlers/notifications/log/route')
})

afterAll(() => {
  delete process.env.LEARNING_HUB_DB
})

const post = (body: unknown) => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

const entry = (decision: string, title: string) => ({
  channel: 'review_due',
  title,
  body: '',
  actionUrl: null,
  decision,
  createdAt: '2026-12-02T00:00:00.000Z',
})

describe('the ledger route records a delivery with its reason', () => {
  it('answers a delivered row with its outcome and words', async () => {
    const res = await logH.POST(
      new Request('http://localhost/api/notifications/log', post(entry('deliver', 'Reviews'))),
    )
    expect(res.status).toBe(200)
    const data = (await res.json()) as {
      ok: boolean
      outcome: string
      reason: string
      words: { en: string; ar: string }
    }
    expect(data.ok).toBe(true)
    expect(data.outcome).toBe('delivered')
    expect(data.reason).toBe('deliver')
    expect(data.words.en).toBe('Delivered')
    expect(data.words.ar).toMatch(/[\u0600-\u06FF]/)
    const event = (data as unknown as { event: { name: string; at: string; fields: object } }).event
    expect(event.name).toBe('notification.delivery.decided')
    expect(event.at).toBe('2026-12-02T00:00:00.000Z')
    expect(Object.keys(event.fields).sort()).toEqual(['channel', 'deliveryId', 'reason'])
  })

  it('answers a suppressed row with the decision as its reason', async () => {
    const res = await logH.POST(
      new Request(
        'http://localhost/api/notifications/log',
        post(entry('suppress_quiet_hours', 'Break')),
      ),
    )
    const data = (await res.json()) as { outcome: string; reason: string; words: { en: string } }
    expect(data.outcome).toBe('suppressed')
    expect(data.reason).toBe('suppress_quiet_hours')
    expect(data.words.en).toBe('Quiet hours (sleep protected)')
  })

  it('still refuses a decision outside the ledger set', async () => {
    const res = await logH.POST(
      new Request('http://localhost/api/notifications/log', post(entry('suppress_whatever', 'x'))),
    )
    expect(res.status).toBe(400)
  })

  it('answers the history feed with counts that stay numbers below the sample minimum', async () => {
    const res = await logH.GET(new Request('http://localhost/api/notifications/log?limit=10'))
    expect(res.status).toBe(200)
    const data = (await res.json()) as {
      entries: unknown[]
      counts: {
        delivered: { display: string; small: boolean; asOf: string }
        suppressed: { display: string; small: boolean }
        boundary: string
      }
    }
    expect(data.entries.length).toBeGreaterThanOrEqual(2)
    expect(data.counts.delivered.small).toBe(true)
    expect(data.counts.delivered.display).toBe('1 of 2')
    expect(data.counts.suppressed.display).toBe('1 of 2')
    expect(data.counts.delivered.asOf).toBeTruthy()
    expect(data.counts.boundary).toContain('UTC')
    const reasons = (
      data as unknown as { reasons: { en: Record<string, string>; ar: Record<string, string> } }
    ).reasons
    expect(Object.keys(reasons.en).sort()).toEqual(Object.keys(reasons.ar).sort())
    expect(reasons.en['suppress_cap']).toBeTruthy()
    expect(reasons.ar['suppress_cap']).toMatch(/[\u0600-\u06FF]/)
    const counts = (
      data as unknown as {
        counts: {
          promise: { key: string; counts: string[] }
          byKey: Record<string, { display: string; small: boolean }>
          sampleMinimum: number
        }
      }
    ).counts
    expect(counts.promise.key).toBe('notification-delivery')
    expect(Object.keys(counts.byKey).sort()).toEqual(
      ['attempted', 'decided', 'delivered', 'suppressed'].sort(),
    )
    expect(counts.sampleMinimum).toBe(100)
    expect(counts.byKey['suppressed']?.display).toBe('1 of 2')
    expect(counts.byKey['decided']?.display).toBe('2 of 2')
  })
})
