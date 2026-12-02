import { describe, expect, it } from 'vitest'
import { exportPartFiles, planPreview, planText } from '../src/chunks/export'
import type { PartRange } from '../src/chunks/split'

const parts: PartRange[] = [
  { id: 'A', name: 'A', start: 1, end: 30 },
  { id: 'B', name: 'B', start: 31, end: 70 },
  { id: 'C', name: 'C', start: 71, end: 100 },
]

describe('exporting parts (18.61 TKN-001 rule 5 and TKN-007)', () => {
  it('export_three_named_files', () => {
    expect(exportPartFiles(parts).map((file) => file.name)).toEqual([
      'A p1-30',
      'B p31-70',
      'C p71-100',
    ])
  })

  it('a private note never leaves the reader plan', () => {
    const plan = planText(
      parts,
      [{ partId: 'A', day: '2026-12-02' }],
      [
        { partId: 'A', text: 'my own reminder', private: true },
        { partId: 'B', text: 'read the tables twice', private: false },
      ],
    )
    expect(plan).not.toContain('my own reminder')
    expect(plan).toContain('read the tables twice')
    expect(plan.split('\n')).toEqual([
      'A: pages 1-30 - 2026-12-02',
      'B: pages 31-70 - read the tables twice',
      'C: pages 71-100',
    ])
  })

  it('dates are left out when the plan has none to give', () => {
    const plan = planText(parts, [{ partId: 'A', day: '2026-12-02' }], [], { includeDates: false })
    expect(plan.split('\n')[0]).toBe('A: pages 1-30')
  })

  it('the preview is the text that will be shared', () => {
    const plan = planText(parts, [], [])
    expect(planPreview(plan)).toEqual({ text: plan, lines: 3 })
    expect(planPreview('')).toEqual({ text: '', lines: 0 })
  })
})
