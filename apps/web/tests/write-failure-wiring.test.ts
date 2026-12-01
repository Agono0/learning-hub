/**
 * A write that fails must say so. These pages carry the person's own work (a grade
 * that drives scheduling, a reflection), so every mutation they declare reports its
 * failure instead of looking stored.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8')

/** Counts `useMutation({` blocks and how many of them declare an `onError`. */
function mutationsWithoutErrorHandler(source: string): number {
  const starts = [...source.matchAll(/useMutation\(\{/g)].map((m) => m.index ?? 0)
  let missing = 0
  for (let i = 0; i < starts.length; i++) {
    const block = source.slice(starts[i]!, starts[i + 1] ?? source.length)
    if (!/onError\s*:/.test(block)) missing++
  }
  return missing
}

describe('write failures are reported', () => {
  it('the review page reports a grade that did not reach the server', () => {
    const page = read('../app/review/page.tsx')
    expect(page).toContain("what: 'your grade'")
    expect(page).toContain('writeFailureNotice')
    // Nothing advances on a failure: the card stays until the grade is stored.
    const gradeBlock = page.slice(page.indexOf('const gradeMutation = useMutation({'))
    expect(gradeBlock.slice(0, 4000)).toContain('onError')
  })

  it('the journal page reports a reflection that did not save', () => {
    const page = read('../app/journal/page.tsx')
    expect(page).toContain("what: 'this reflection'")
    expect(page).toContain('writeFailureNotice')
  })

  it('the quotes page reports a quote and a favourite that did not save', () => {
    const page = read('../app/quotes/page.tsx')
    expect(page).toContain("what: 'your quote'")
    expect(page).toContain("what: 'that favourite'")
  })

  it('every mutation on those pages declares an onError', () => {
    expect(mutationsWithoutErrorHandler(read('../app/review/page.tsx'))).toBe(0)
    expect(mutationsWithoutErrorHandler(read('../app/journal/page.tsx'))).toBe(0)
    expect(mutationsWithoutErrorHandler(read('../app/quotes/page.tsx'))).toBe(0)
  })
})
