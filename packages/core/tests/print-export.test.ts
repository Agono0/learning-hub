/**
 * The sheet-range export: what the reader typed becomes the sheets that print, or the reason none
 * do. A range the document does not have refuses rather than printing everything (PLAT-640 rule 2),
 * and a range larger than one pass is split and explained (PLAT-900 rule 2).
 */
import { describe, expect, it } from 'vitest'
import { planSheetExport } from '../src/cards/print-export'
import { DEFAULT_MAX_PAGES_PER_PASS } from '../src/platform-print/pdf'

describe('the sheets a range asks for', () => {
  it('prints the whole document when the reader typed nothing', () => {
    const plan = planSheetExport(40, '', '')
    expect(plan.valid).toBe(true)
    expect(plan.problem).toBe('ok')
    expect(plan.from).toBe(1)
    expect(plan.to).toBe(40)
    expect(plan.sheets).toBe(40)
  })

  it('prints only the sheets between the two numbers', () => {
    const plan = planSheetExport(40, '3', '12')
    expect(plan.valid).toBe(true)
    expect(plan.from).toBe(3)
    expect(plan.to).toBe(12)
    expect(plan.sheets).toBe(10)
  })

  it('takes one end from the document when only the other was typed', () => {
    expect(planSheetExport(40, '30', '').to).toBe(40)
    expect(planSheetExport(40, '', '7').from).toBe(1)
  })

  it('accepts a single sheet as a range of one', () => {
    const plan = planSheetExport(40, '9', '9')
    expect(plan.valid).toBe(true)
    expect(plan.sheets).toBe(1)
  })
})

describe('a range the document does not have', () => {
  it('refuses a first sheet below one', () => {
    const plan = planSheetExport(40, '0', '12')
    expect(plan.valid).toBe(false)
    expect(plan.problem).toBe('out-of-range')
    expect(plan.sheets).toBe(0)
  })

  it('refuses a last sheet past the end of the document', () => {
    const plan = planSheetExport(40, '3', '41')
    expect(plan.valid).toBe(false)
    expect(plan.problem).toBe('out-of-range')
  })

  it('refuses a range that ends before it starts', () => {
    const plan = planSheetExport(40, '12', '3')
    expect(plan.valid).toBe(false)
    expect(plan.problem).toBe('out-of-range')
  })

  it('refuses something that is not a number at all', () => {
    expect(planSheetExport(40, 'three', '12').problem).toBe('not-a-number')
    expect(planSheetExport(40, '3', '1.5').problem).toBe('not-a-number')
    expect(planSheetExport(40, '-3', '12').problem).toBe('not-a-number')
  })

  it('refuses to print a document with no sheets', () => {
    expect(planSheetExport(0, '', '').problem).toBe('no-sheets')
    expect(planSheetExport(0, '', '').valid).toBe(false)
  })

  it('never offers a pass plan for a refused range', () => {
    const plan = planSheetExport(40, '30', '2')
    expect(plan.passes).toEqual([])
    expect(plan.explainsPasses).toBe(false)
  })
})

describe('an export larger than one pass', () => {
  it('keeps a range that fits one pass in one pass, unexplained', () => {
    const plan = planSheetExport(200, '1', String(DEFAULT_MAX_PAGES_PER_PASS))
    expect(plan.passes).toHaveLength(1)
    expect(plan.explainsPasses).toBe(false)
  })

  it('splits a range past the pass limit into contiguous passes covering it', () => {
    const plan = planSheetExport(200, '1', '120')
    expect(plan.sheets).toBe(120)
    expect(plan.passes).toEqual([
      { from: 1, to: 50 },
      { from: 51, to: 100 },
      { from: 101, to: 120 },
    ])
    expect(plan.explainsPasses).toBe(true)
  })

  it('counts the passes from the range, not from the document', () => {
    // 60 sheets starting at 100: two passes, both inside the range the reader asked for.
    const plan = planSheetExport(200, '100', '159')
    expect(plan.passes).toEqual([
      { from: 1, to: 50 },
      { from: 51, to: 60 },
    ])
    expect(plan.explainsPasses).toBe(true)
  })

  it('takes the pass size it is given', () => {
    const plan = planSheetExport(40, '1', '40', 15)
    expect(plan.passes).toEqual([
      { from: 1, to: 15 },
      { from: 16, to: 30 },
      { from: 31, to: 40 },
    ])
  })
})
