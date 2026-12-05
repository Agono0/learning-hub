/**
 * RPR-103: the drill log the page sends after the last item, and the rule that a decision re-reads
 * the audit instead of patching local state. Both are node-testable: one is a request body, the
 * other is a wiring fact about the page.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { drillLogBody } from '../src/lib/interference-drill'

const drill = { a: 1, b: 2, items: [{ cardId: 1 }, { cardId: 2 }, { cardId: 2 }, { cardId: 1 }] }

describe('drillLogBody', () => {
  it('carries the counted correct against the drill item total', () => {
    expect(drillLogBody(drill, 3)).toEqual({
      action: 'drill-log',
      a: 1,
      b: 2,
      correct: 3,
      total: 4,
    })
  })

  it('takes the total from the drill, never from the caller', () => {
    expect(drillLogBody(drill, 0).total).toBe(drill.items.length)
    expect(drillLogBody(drill, drill.items.length).total).toBe(drill.items.length)
    const shorter = { a: 5, b: 6, items: [{ cardId: 5 }, { cardId: 6 }] }
    expect(drillLogBody(shorter, 1).total).toBe(2)
  })
})

describe('the interference page wiring', () => {
  const page = readFileSync(join(__dirname, '../app/interference/page.tsx'), 'utf8')

  it('logs a finished drill through drillLogBody', () => {
    expect(page).toContain('await act(drillLogBody(drill, r))')
    expect(page).not.toContain("action: 'drill-log',")
  })

  it('re-reads the audit after a decision instead of patching local state', () => {
    // Every decision path awaits act(...) and then load(); no local setData patch anywhere.
    expect(page).toMatch(/await act\([\s\S]{0,200}await load\(\)/)
    expect(page).not.toMatch(/setData\(\(/)
  })
})
