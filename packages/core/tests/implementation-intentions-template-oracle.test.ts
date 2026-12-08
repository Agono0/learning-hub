import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import {
  CANONICAL_PLAN_TEMPLATES,
  VALIDATED_PLAN_TEMPLATES,
} from '../src/implementation-intentions/content'

/**
 * The oracle: the private template schema the content bank used to validate
 * itself with, kept verbatim. The validator now runs at import, so the check
 * here is that the bank it accepts is the bank the oracle accepted, field for
 * field, and that the shapes the oracle refused are still refused.
 */
const templateOracle = z.object({
  id: z.string().min(1),
  domain: z.string().min(1),
  habitName: z.string().min(1),
  triggerKind: z.enum(['time', 'place', 'event', 'internal_state']),
  triggerFrame: z.string().min(1),
  actionFrame: z.string().min(1),
  commonObstacle: z.string().min(1),
  obstacleResponseFrame: z.string().min(1),
  complexityFactor: z.number().min(0.25).max(3),
})

describe('implementation-intentions: the template bank against the zod schema it replaced', () => {
  it('accepts every canonical template exactly as the oracle did', () => {
    for (const template of CANONICAL_PLAN_TEMPLATES) {
      const parsed = templateOracle.safeParse(template)
      expect(parsed.success, template.id).toBe(true)
      if (parsed.success) {
        expect(parsed.data, template.id).toEqual(template)
      }
    }
  })

  it('publishes the bank it validated, unchanged', () => {
    expect(VALIDATED_PLAN_TEMPLATES).toEqual(CANONICAL_PLAN_TEMPLATES)
  })

  it('records the shapes the oracle refused', () => {
    const good: Record<string, unknown> = { ...CANONICAL_PLAN_TEMPLATES[0]! }
    const refused: Record<string, unknown>[] = [
      { ...good, id: '' },
      { ...good, habitName: 7 },
      { ...good, triggerKind: 'weather' },
      { ...good, complexityFactor: 0.1 },
      { ...good, complexityFactor: 4 },
      { ...good, complexityFactor: Number.NaN },
    ]
    for (const candidate of refused) {
      expect(templateOracle.safeParse(candidate).success, JSON.stringify(candidate)).toBe(false)
    }
  })
})
