/**
 * @file apps/web/tests/implementation-intentions-deck-scope.test.ts
 * @description Handler tests for the two IMI-103 divergences the spec named:
 * a deck for a template subset no longer drags the whole obstacle library, and
 * two goals built from one template get distinct plan ids.
 */

import { describe, expect, it } from 'vitest'
import { OwnerRequest as Request } from './helpers/principal'
import {
  getCanonicalPlanTemplates,
  OBSTACLE_LIBRARY,
} from '@learning-hub/core/implementation-intentions'
import { POST } from '../src/server/handlers/implementation-intentions/route'

const post = (body: unknown) =>
  POST(
    new Request('http://localhost/api/implementation-intentions', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )

const templateId = getCanonicalPlanTemplates()[0]!.id
const obstacleId = OBSTACLE_LIBRARY[0]!.id

describe('implementation intentions deck scope', () => {
  it('returns only the template card when a subset is asked for', async () => {
    const res = await post({ action: 'generate_deck', templateIds: [templateId] })
    expect(res.status).toBe(200)
    const data = await res.json()

    expect(data.count).toBe(1)
    expect(data.cards.map((c: { sourceRef: string }) => c.sourceRef)).toEqual([
      `ii-template:${templateId}`,
    ])
  })

  it('adds the obstacles an obstacleIds list names, and only those', async () => {
    const res = await post({
      action: 'generate_deck',
      templateIds: [templateId],
      obstacleIds: [obstacleId],
    })
    const data = await res.json()

    expect(data.count).toBe(2)
    expect(data.cards.map((c: { sourceRef: string }) => c.sourceRef)).toEqual([
      `ii-template:${templateId}`,
      `ii-obstacle:${obstacleId}`,
    ])
  })

  it('keeps the whole deck when no filter is sent', async () => {
    const res = await post({ action: 'generate_deck' })
    const data = await res.json()

    expect(data.count).toBe(getCanonicalPlanTemplates().length + OBSTACLE_LIBRARY.length)
  })

  it('rejects a body whose obstacleIds is not a string array', async () => {
    const res = await post({ action: 'generate_deck', obstacleIds: 'ii-obstacle' })
    expect(res.status).toBe(400)
  })
})

describe('implementation intentions plan ids', () => {
  it('gives two goals from one template distinct plan ids', async () => {
    const first = await (
      await post({ action: 'instantiate', templateId, goal: 'Master organic chemistry' })
    ).json()
    const second = await (
      await post({ action: 'instantiate', templateId, goal: 'Pass the cardiology exam' })
    ).json()

    expect(first.plan.id).not.toBe(second.plan.id)
    expect(first.plan.id.startsWith(`plan-${templateId}-`)).toBe(true)
  })

  it('still 404s an unknown template before instantiating', async () => {
    const res = await post({ action: 'instantiate', templateId: 'nope', goal: 'Anything' })
    expect(res.status).toBe(404)
  })
})
