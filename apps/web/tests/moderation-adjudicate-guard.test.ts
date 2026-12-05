/**
 * The moderation panel's adjudication (#2601).
 *
 * The adjudicate form submitted `Number(value)` while the field it read was the second-mark input
 * further up the panel, so a moderator who never touched it adjudicated 0 - a decided grade the
 * moderator never chose. And adjudicate and release-now were one click each, with no second look.
 *
 * The mark now comes from a field the form itself renders, is refused when empty or not a number,
 * and both actions ask before they run.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { adjudicateValue } from '../src/components/CourseModerationPanel'

describe('adjudicateValue', () => {
  it('refuses an empty or non-numeric field instead of adjudicating zero', () => {
    expect(adjudicateValue('')).toBeNull()
    expect(adjudicateValue('   ')).toBeNull()
    expect(adjudicateValue('nope')).toBeNull()
  })

  it('reads the mark the field actually holds, including a real zero', () => {
    expect(adjudicateValue('7')).toBe(7)
    expect(adjudicateValue(' 6.5 ')).toBe(6.5)
    // A mark of 0 is a decision; it is not the same thing as an empty field.
    expect(adjudicateValue('0')).toBe(0)
  })
})

describe('the moderation panel asks before it decides', () => {
  const src = readFileSync(
    new URL('../src/components/CourseModerationPanel.tsx', import.meta.url),
    'utf8',
  )

  it('no longer adjudicates with the second-mark field', () => {
    expect(src).not.toContain('value: Number(value)')
  })

  it('adjudicates with its own field and confirms both destructive actions', () => {
    expect(src).toContain('value: mark')
    expect(src).toContain('setAdjudicateMark')
    expect(src).toContain("setConfirming('adjudicate')")
    expect(src).toContain("setConfirming('release')")
    expect(src).toContain("t.t('l9.mod.confirmAdjudicate')")
    expect(src).toContain("t.t('l9.mod.confirmRelease')")
  })
})
