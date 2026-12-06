import { readFileSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { normaliseRetest, retestMatches } from '../src/lib/pretest-retest'

const WEB = pathResolve(dirname(fileURLToPath(import.meta.url)), '..')

describe('pretest retest grading', () => {
  it('ignores case, punctuation, spacing and articles', () => {
    expect(retestMatches('  The  Krebs cycle. ', 'krebs cycle')).toBe(true)
    expect(retestMatches('a mitochondrion!', 'The mitochondrion')).toBe(true)
    expect(normaliseRetest('Hello,   WORLD')).toBe('hello world')
  })

  it('still rejects a different answer and an empty one', () => {
    expect(retestMatches('golgi body', 'mitochondrion')).toBe(false)
    expect(retestMatches('   ', 'mitochondrion')).toBe(false)
    expect(retestMatches('the', 'a')).toBe(false)
  })

  it('keeps non-latin letters', () => {
    expect(retestMatches('الميتوكوندريا', 'الميتوكوندريا.')).toBe(true)
  })

  it('is the check behind the Correct recall button', () => {
    const lab = readFileSync(join(WEB, 'src/components/PretestingLab.tsx'), 'utf8')
    expect(lab).toContain('retestMatches(retestInput, candidate.target)')
  })
})

describe('pretest telemetry strip', () => {
  it('renders only after at least one card has run', () => {
    const lab = readFileSync(join(WEB, 'src/components/PretestingLab.tsx'), 'utf8')
    expect(lab).toContain('{report.cards.length > 0 && (')
    expect(lab.indexOf('{report.cards.length > 0 && (')).toBeLessThan(lab.indexOf('Mean multiplier'))
  })
})
