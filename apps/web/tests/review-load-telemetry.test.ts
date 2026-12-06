/**
 * @file apps/web/tests/review-load-telemetry.test.ts
 * @description CLO-102 acceptance: the review page's overload banner against the REAL route reply
 * shape (the handler is called, not a hand-written mock), an error burst, a clean session and a
 * failed post.
 */
import { describe, expect, it } from 'vitest'
import { POST as loadPOST } from '../src/server/handlers/cognitive/load/route'
import {
  recentErrorCount,
  reportLoad,
  type LoadTelemetrySender,
} from '../src/lib/review-load-telemetry'
import { OwnerRequest as Request } from './helpers/principal'

/** Sender that forwards to the real handler, so the shape under test is the route's own. */
const realRoute: LoadTelemetrySender = async (path, _method, body) => {
  const res = await loadPOST(
    new Request(`http://x${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // No cardId: the row is stored with a null card, so no card fixture is needed.
      body: JSON.stringify({ ...body, cardId: undefined }),
    }),
  )
  return (await res.json()) as never
}

const g = (...grades: number[]) => grades.map((grade) => ({ grade }))

describe('43 CLO-102 review page overload banner', () => {
  it('shows plain-words text after 3 grade-1 results in the last 5 cards', async () => {
    const alert = await reportLoad(realRoute, {
      cardId: 1,
      responseLatencyMs: 3000,
      results: g(3, 1, 3, 1, 1),
    })
    expect(alert?.zone).toBe('overload')
    expect(alert?.message).toMatch(/worked answer/)
  })

  it('shows nothing for a clean session', async () => {
    const alert = await reportLoad(realRoute, {
      cardId: 1,
      responseLatencyMs: 3000,
      results: g(3, 3, 4, 3, 3),
    })
    expect(alert).toBeNull()
  })

  it('counts only the last five results', () => {
    expect(recentErrorCount(g(1, 1, 1, 3, 3, 3, 3, 3))).toBe(0)
    expect(recentErrorCount(g(1, 1, 1, 3, 3))).toBe(3)
  })

  it('resolves to null when the post fails, so grading is never interrupted', async () => {
    const failing: LoadTelemetrySender = () => Promise.reject(new Error('network down'))
    await expect(
      reportLoad(failing, { cardId: 1, responseLatencyMs: 10, results: g(1, 1, 1) }),
    ).resolves.toBeNull()
  })

  it('ignores an overload reply that carries no suggestion text', async () => {
    const bare: LoadTelemetrySender = async () => ({
      ok: true,
      evaluation: { flowZone: 'overload' },
    })
    expect(await reportLoad(bare, { cardId: 1, responseLatencyMs: 10, results: g(1) })).toBeNull()
  })
})
