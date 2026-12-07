/**
 * RPR-101: a passage must be 40 trimmed characters before the learner can leave the edit phase.
 * Thirty-nine cannot start studying, forty can, and padding never counts. The page and this test
 * read the same constant, so the label and the gate cannot drift apart.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { canStartStudy, MIN_PASSAGE_LENGTH } from '../src/lib/free-recall-passage'

const chars = (n: number) => 'a'.repeat(n)

describe('canStartStudy', () => {
  it('refuses thirty-nine characters and accepts forty', () => {
    expect(MIN_PASSAGE_LENGTH).toBe(40)
    expect(canStartStudy(chars(39))).toBe(false)
    expect(canStartStudy(chars(40))).toBe(true)
  })

  it('counts trimmed length, so padding never gets a short passage through', () => {
    expect(canStartStudy(`   ${chars(39)}   `)).toBe(false)
    expect(canStartStudy(`   ${chars(40)}   `)).toBe(true)
  })

  it('refuses whitespace alone and accepts a real passage', () => {
    expect(canStartStudy(' '.repeat(60))).toBe(false)
    expect(
      canStartStudy('Photosynthesis converts sunlight into chemical energy inside chloroplasts.'),
    ).toBe(true)
  })
})

describe('the free recall page uses the gate', () => {
  const page = readFileSync(join(__dirname, '../app/free-recall/page.tsx'), 'utf8')

  it('disables the start button through canStartStudy and labels the threshold from the constant', () => {
    expect(page).toContain('disabled={!canStartStudy(passage)}')
    expect(page).not.toMatch(/passage\.trim\(\)\.length\s*<\s*40/)
    expect(page).toContain(
      "t('s4.el.freeRecall.passageLabel', { count: MIN_PASSAGE_LENGTH })",
    )
  })
})
