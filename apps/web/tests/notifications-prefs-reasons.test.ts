/**
 * The policy endpoint serves the decision reasons in both app languages from
 * one source, so a suppressed notification cannot read one way in the history
 * feed and another way in the settings screen.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { OwnerRequest as Request } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-prefs-reasons-')), 'api.db')

let prefsH: typeof import('@/server/handlers/notifications/prefs/route')

beforeAll(async () => {
  prefsH = await import('@/server/handlers/notifications/prefs/route')
})

type Payload = {
  decisionReasons: Record<string, string>
  decisionReasonsAr: Record<string, string>
}

const read = async (): Promise<Payload> => {
  const res = await prefsH.GET(new Request('http://localhost/api/notifications/prefs'))
  expect(res.status).toBe(200)
  return (await res.json()) as Payload
}

describe('/api/notifications/prefs serves the delivery reasons in both languages', () => {
  it('names every ledger decision code in English and in Arabic', async () => {
    const { DELIVERY_DECISIONS } = await import('@learning-hub/core/notification-center')
    const data = await read()
    for (const decision of DELIVERY_DECISIONS) {
      expect(data.decisionReasons[decision]).toBeTruthy()
      expect(data.decisionReasonsAr[decision]).toMatch(/[\u0600-\u06FF]/)
    }
  })

  it('keeps the English wording identical to the history feed source', async () => {
    const { DELIVERY_DECISION_REASON } = await import('@learning-hub/core/notification-center')
    const data = await read()
    for (const [decision, words] of Object.entries(DELIVERY_DECISION_REASON)) {
      expect(data.decisionReasons[decision]).toBe(words)
    }
  })

  it('covers the failure reason the ledger cannot yet write, so a client never renders a code', async () => {
    const data = await read()
    expect(data.decisionReasons['delivery-error']).toBeTruthy()
    expect(data.decisionReasonsAr['delivery-error']).toMatch(/[\u0600-\u06FF]/)
  })

  it('serves both maps with the same key set, so neither language is short a reason', async () => {
    const data = await read()
    expect(Object.keys(data.decisionReasons).sort()).toEqual(
      Object.keys(data.decisionReasonsAr).sort(),
    )
    expect(Object.keys(data.decisionReasons).length).toBeGreaterThanOrEqual(7)
  })
})
