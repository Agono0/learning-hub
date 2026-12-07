import { readFileSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * When the countdown reaches zero the page submits the paper. The effect depends on a mutation
 * object whose identity is not stable, so the submit is latched by a ref rather than by the
 * timerActive state alone.
 */
const WEB = pathResolve(dirname(fileURLToPath(import.meta.url)), '..')
const src = readFileSync(join(WEB, 'app/exam-sim/page.tsx'), 'utf8')

describe('exam sim expiry submit', () => {
  it('latches the expiry submit with a ref and sets it before mutating', () => {
    expect(src).toContain('const expirySubmittedRef = useRef(false)')
    expect(src).toContain('secondsRemaining <= 0 && !expirySubmittedRef.current')
    expect(src.indexOf('expirySubmittedRef.current = true')).toBeLessThan(
      src.indexOf('gradeExamMutation.mutate()', src.indexOf('expirySubmittedRef.current = true')),
    )
  })

  it('re-arms the latch when a timer starts', () => {
    expect(src).toMatch(/if \(!timerActive\) return\s*\n\s*expirySubmittedRef\.current = false/)
  })
})
