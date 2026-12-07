/**
 * Every refusal the card-schedule routes can answer has a sentence (#2815).
 *
 * The page maps a refusal to `l6c.cs.err.<code>` and falls back to the generic line when the key is
 * missing, so a code without a key is not a crash - it is the one refusal a reader is most likely to
 * meet (an undo of a card that changed under them, a card deleted in another tab) reading as "That
 * did not run." The codes below are read out of `schedule-actions` itself, so a new refusal added
 * there fails this test until it has copy in both locales.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l6c-card-schedule'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l6c-card-schedule.ar'

const actions = readFileSync(
  new URL('../../../packages/core/src/cards/schedule-actions.ts', import.meta.url),
  'utf8',
)

const refusalCodes = [...new Set([...actions.matchAll(/refusal: '([a-z_]+)'/g)].map((m) => m[1]))]

// The routes answer this one themselves when the card is gone (`handlers/cards/[id]/set-due/route.ts`),
// so it is not a `ScheduleRefusal` and the scan above cannot see it.
const codes = [...refusalCodes, 'card_not_found']

describe('card-schedule refusal copy', () => {
  it('reads the refusal codes out of the planner', () => {
    expect(refusalCodes.length).toBeGreaterThan(4)
    expect(refusalCodes).toContain('card_changed_since')
    expect(refusalCodes).toContain('bad_snapshot')
  })

  it('has an English sentence for every code the routes can answer', () => {
    for (const code of codes) {
      expect(en[`l6c.cs.err.${code}`]).toBeTruthy()
    }
  })

  it('has an Arabic sentence, not the English one, for every code', () => {
    for (const code of codes) {
      const text = ar[`l6c.cs.err.${code}`]
      expect(text).toBeTruthy()
      expect(text).toMatch(/[\u0600-\u06FF]/)
      expect(text).not.toBe(en[`l6c.cs.err.${code}`])
    }
  })
})
