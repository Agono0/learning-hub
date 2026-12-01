import { describe, expect, it } from 'vitest'
import { exportFiles, partFilename, planText, sharePreview } from '../src/chunks/export'
import { setSummary } from '../src/chunks/summary'
import type { PageRange } from '../src/chunks/split'

const ABC: PageRange[] = [
  { id: 'a', name: 'A', start: 1, end: 30 },
  { id: 'b', name: 'B', start: 31, end: 70 },
  { id: 'c', name: 'C', start: 71, end: 100 },
]
const GOALS = [
  { id: 'a', name: 'A', dayKey: '2026-12-02' },
  { id: 'b', name: 'B', dayKey: '2026-12-05' },
  { id: 'c', name: 'C', dayKey: '2026-12-08' },
]

describe('the plan text (TKN-007 rules 1 to 3)', () => {
  it('lists the parts with their pages and days', () => {
    const text = planText(ABC, { title: 'Week 1', goals: GOALS, startDay: 'Starts 2026-12-02' })
    expect(text.split('\n')).toEqual([
      'Week 1',
      'Starts 2026-12-02',
      'A — pp. 1-30 — 2026-12-02',
      'B — pp. 31-70 — 2026-12-05',
      'C — pp. 71-100 — 2026-12-08',
    ])
  })

  it('carries no private note, whatever the reader wrote', () => {
    const summaries = setSummary(
      [{ id: 'a', text: 'my private thought about A' }],
      'a',
      'my private thought about A',
    )
    const text = planText(ABC, { title: 'Week 1', goals: GOALS })
    expect(text).not.toContain('private')
    expect(JSON.stringify(summaries)).toContain('private')
  })

  it('writes a single page part as one page rather than a range', () => {
    expect(partFilename({ id: 'x', name: 'Preface', start: 5, end: 5 })).toBe('Preface (p. 5).md')
  })
})

describe('files (TKN-007 rules 1 and 4)', () => {
  it('makes one file per part in order, named from the part and its pages', () => {
    const files = exportFiles(ABC, { title: 'Week 1', goals: GOALS })
    expect(files.map((file) => file.filename)).toEqual([
      'A (pp. 1-30).md',
      'B (pp. 31-70).md',
      'C (pp. 71-100).md',
    ])
    expect(files[1]!.content).toContain('2026-12-05')
  })

  it('replaces the characters a file system refuses', () => {
    expect(partFilename({ id: 'x', name: 'Part 1/2: notes', start: 1, end: 4 })).toBe(
      'Part 1-2- notes (pp. 1-4).md',
    )
  })
})

describe('preview (TKN-007 rule 4)', () => {
  it('shows the text and how many files it would make before anything leaves', () => {
    const preview = sharePreview(ABC, { title: 'Week 1' })
    expect(preview.fileCount).toBe(3)
    expect(preview.names).toEqual(['A (pp. 1-30).md', 'B (pp. 31-70).md', 'C (pp. 71-100).md'])
    expect(preview.text).toContain('Week 1')
  })
})
