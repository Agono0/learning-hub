/**
 * The render sweep's fetch stub can answer `{ data: {} }` (issue #2325).
 *
 * Three routes crashed in the sweep with "Cannot read properties of undefined" because the page
 * guarded the envelope and not the field inside it: `cards.data?.cards.length` throws the moment
 * a data field exists without a cards array, and `pendingCloseOut(data.snapshots, ...)` throws inside
 * its own `.map`. The `?? 0` that follows each read guards the result, not the read, so it cannot help.
 *
 * This is a source ratchet, the same shape as the numerals sweep: the two reads that crashed stay
 * guarded, and a rewrite back to the unguarded chain fails here rather than in a sweep run nobody
 * reads.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const source = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')

describe('a page reads a response envelope it cannot trust', () => {
  it('the decks page guards the cards array, not only the envelope', () => {
    const decks = source('../app/decks/page.tsx')
    // The exact read the sweep crashed on: `cards.data?.cards.length` with no `?` after `cards`.
    expect(decks).not.toMatch(/cards\.data\?\.cards\.length/)
    expect(decks).toMatch(/cards\.data\?\.cards\?\.length/)
  })

  it('the planner close-out card guards both arrays before calling pendingCloseOut', () => {
    const card = source('../src/components/planner/CloseOutCard.tsx')
    expect(card).toMatch(/data && data\.snapshots && data\.records/)
    expect(card).toMatch(/pendingCloseOut\(data\.snapshots, data\.records, data\.today\)/)
    // A bare `data ?` in front of the call is the shape that crashed.
    expect(card).not.toMatch(/data \? pendingCloseOut\(/)
  })
})
