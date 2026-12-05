/**
 * DBA-101 rule 4: a ruling is gated on trimmed length. Fourteen characters cannot be submitted,
 * fifteen can, and padding never counts toward the minimum. The page and this test read the same
 * constant, so the number cannot drift between them.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { canSubmitVerdict, MIN_VERDICT_LENGTH } from '../src/lib/debate-verdict'

describe('canSubmitVerdict', () => {
  it('refuses fourteen characters and accepts fifteen', () => {
    expect(MIN_VERDICT_LENGTH).toBe(15)
    expect(canSubmitVerdict('abcdefghijklmn')).toBe(false)
    expect(canSubmitVerdict('abcdefghijklmno')).toBe(true)
  })

  it('counts trimmed length, so padding never gets a short ruling through', () => {
    expect(canSubmitVerdict('   abcdefghijklmn   ')).toBe(false)
    expect(canSubmitVerdict('   abcdefghijklmno   ')).toBe(true)
  })

  it('refuses whitespace alone and accepts a real sentence', () => {
    expect(canSubmitVerdict('               ')).toBe(false)
    expect(canSubmitVerdict('Both sides are right under different conditions.')).toBe(true)
  })
})

describe('the debate page uses the gate', () => {
  const page = readFileSync(join(__dirname, '../app/debate/page.tsx'), 'utf8')

  it('disables the ruling button through canSubmitVerdict, not an inline length check', () => {
    expect(page).toContain('disabled={!canSubmitVerdict(verdict)}')
    expect(page).not.toMatch(/verdict\.trim\(\)\.length\s*<\s*15/)
  })
})
