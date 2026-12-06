/**
 * The owner's form tools say words, not codes (#3346): every refusal kind the intake
 * router emits has a label, the storage line cannot be reordered by the bidi algorithm,
 * and a form's state badge prints a word instead of the enum.
 */
import { describe, expect, it } from 'vitest'
import { ABUSE_KIND_LABEL, abuseTotals, formStateLabel, storageLine } from '../src/lib/form-owner'

/** The isolate pair `lib/studio-a11y.ts` uses for a figure: LRI ... PDI. */
const LRI = '\u2066'
const PDI = '\u2069'
const ISOLATED = new RegExp(`${LRI}[^${PDI}]*${PDI}`, 'g')

describe('abuse kind labels', () => {
  it('labels the kind the intake router emits, so the code never reaches the reader', () => {
    // platform/intake.ts logs `rate_limited`; the label map keyed `rate`, so the panel
    // printed the raw enum.
    expect(ABUSE_KIND_LABEL.rate_limited).toBe('Too many requests')
    expect(abuseTotals([{ kind: 'rate_limited', count: 3 }])[0].label).toBe('Too many requests')
  })

  it('keeps the kind that rows written before the rename were logged under', () => {
    expect(abuseTotals([{ kind: 'rate', count: 1 }])[0].label).toBe('Too many requests')
  })
})

describe('storageLine', () => {
  it('isolates each figure so an Arabic paragraph cannot move the count', () => {
    const line = storageLine(12 * 1024 * 1024, 50 * 1024 * 1024)
    const runs = line.match(ISOLATED) ?? []
    expect(runs).toHaveLength(3)
    expect(line.startsWith(LRI)).toBe(true)
    expect(runs[2]).toContain('%')
  })

  it('reports a zero share when the cap is zero rather than dividing by it', () => {
    expect(storageLine(1024, 0)).toContain(`${LRI}0%${PDI}`)
  })
})

describe('formStateLabel', () => {
  it('gives every state the badge can meet a word', () => {
    expect(formStateLabel('draft')).toBe('Draft')
    expect(formStateLabel('published')).toBe('Published')
    expect(formStateLabel('scheduled')).toBe('Scheduled')
    expect(formStateLabel('closed')).toBe('Closed')
  })

  it('leaves an unknown state visible rather than blank', () => {
    expect(formStateLabel('archived')).toBe('archived')
  })
})
