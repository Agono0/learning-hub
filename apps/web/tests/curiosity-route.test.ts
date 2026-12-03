/**
 * @file apps/web/tests/curiosity-route.test.ts
 * @description Acceptance check for RSN-181: the metrics action refuses a clue
 * count the mystery does not have, instead of damping past zero.
 */

import { describe, expect, it } from 'vitest'
import { CALIBRATED_CURIOSITY_MYSTERIES } from '@learning-hub/core/curiosity'
import { POST } from '../src/server/handlers/curiosity/route'
import { OwnerRequest as Request } from './helpers/principal'

const mystery = Object.values(CALIBRATED_CURIOSITY_MYSTERIES)[0]!

function post(body: unknown): Request {
  return new Request('http://localhost/api/curiosity', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

describe('POST /api/curiosity metrics', () => {
  it('accepts a clue count the mystery has', async () => {
    const res = await POST(
      post({
        action: 'metrics',
        mysteryId: mystery.id,
        priorKnowledgeLevel: 0.4,
        cluesRevealedCount: mystery.clues.length,
        isResolved: false,
      }),
    )
    expect(res.status).toBe(200)
  })

  it('rejects a clue count above the mystery total', async () => {
    const res = await POST(
      post({
        action: 'metrics',
        mysteryId: mystery.id,
        priorKnowledgeLevel: 0.4,
        cluesRevealedCount: mystery.clues.length + 1,
        isResolved: false,
      }),
    )
    expect(res.status).toBe(400)
  })
})
