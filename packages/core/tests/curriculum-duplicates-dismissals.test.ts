import { describe, expect, it } from 'vitest'
import { analyzeCourse } from '../src/curriculum/authoring'
import {
  DUPLICATE_HELP,
  applyDuplicateDismissals,
  dismissalFor,
  duplicateTextHash,
  formatDuplicateScore,
  isDuplicateDismissed,
  isDuplicateFinding,
} from '../src/curriculum/authoring/duplicates'
import { edit } from './authoring-fixtures'

/** A course with one near-duplicate pair across two lessons. */
const withDuplicate = () =>
  edit((x) => {
    const copy = JSON.parse(JSON.stringify(x.modules[0]!.lessons[0]!.exercises[0]!))
    copy.id = 'dup1'
    copy.prompt = 'Which clause filters rows in a SELECT query ?'
    x.modules[1]!.lessons[0]!.exercises.push(copy)
  })

const dupFindings = (c: ReturnType<typeof withDuplicate>) =>
  analyzeCourse(c).findings.filter(isDuplicateFinding)

describe('dismissing an intended repetition (LMS-273)', () => {
  it('holds the pair dismissed while the text is unchanged', () => {
    const findings = dupFindings(withDuplicate())
    expect(findings.length).toBeGreaterThan(0)
    const dismissals = findings.map(dismissalFor)
    const review = applyDuplicateDismissals(findings, dismissals)
    expect(review.open).toEqual([])
    expect(review.dismissedCount).toBe(findings.length)
  })

  it('reopens the pair when one side is edited', () => {
    const before = dupFindings(withDuplicate())
    const dismissals = before.map(dismissalFor)
    const edited = edit((x) => {
      x.modules[1]!.lessons[0]!.exercises.at(-1)!.prompt =
        'Which clause keeps only the rows a condition allows?'
    }, withDuplicate())
    const after = dupFindings(edited)
    const review = applyDuplicateDismissals(after, dismissals)
    // Either the pair is gone (no longer similar) or it came back with a new text.
    for (const f of after) expect(isDuplicateDismissed(f, dismissals)).toBe(false)
    expect(review.dismissedCount).toBe(0)
  })

  it('counts only the dismissals that still apply', () => {
    const findings = dupFindings(withDuplicate())
    const review = applyDuplicateDismissals(findings, [dismissalFor(findings[0]!)])
    expect(review.dismissedCount).toBe(1)
    expect(review.open).toHaveLength(findings.length - 1)
  })

  it('leaves every other finding alone', () => {
    const all = analyzeCourse(withDuplicate()).findings
    const review = applyDuplicateDismissals(all, [])
    const dup = all.filter(isDuplicateFinding).length
    expect(review.others).toHaveLength(all.length - dup)
    expect(review.others.every((f) => !isDuplicateFinding(f))).toBe(true)
  })

  it('hashes the evidence it was made about, not just the location', () => {
    const [first] = dupFindings(withDuplicate())
    const same = { ...first!, evidence: first!.evidence }
    const changed = { ...first!, evidence: `${first!.evidence} (edited)` }
    const dismissals = [dismissalFor(same)]
    expect(isDuplicateDismissed(same, dismissals)).toBe(true)
    expect(isDuplicateDismissed(changed, dismissals)).toBe(false)
    expect(duplicateTextHash('a')).not.toBe(duplicateTextHash('b'))
  })

  it('asks a question rather than reporting an error', () => {
    for (const f of dupFindings(withDuplicate())) expect(f.message).toContain('?')
  })
})

describe('what the match cannot see (LMS-274)', () => {
  it('states the limits of the comparison', () => {
    expect(DUPLICATE_HELP.lines.length).toBeGreaterThanOrEqual(3)
    expect(DUPLICATE_HELP.lines.join(' ')).toContain('compares words, not meaning')
    expect(DUPLICATE_HELP.lines.join(' ')).toContain('Spaced review')
    expect(DUPLICATE_HELP.footer).toContain('No tool replaces reading')
  })

  it('shows a score to two decimal places', () => {
    expect(formatDuplicateScore(0.8234)).toBe('0.82')
    expect(formatDuplicateScore(1)).toBe('1.00')
    expect(formatDuplicateScore(0.7)).toBe('0.70')
  })
})
