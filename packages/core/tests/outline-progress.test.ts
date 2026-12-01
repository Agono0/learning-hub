import { describe, expect, it } from 'vitest'
import { buildOutline } from '../src/outline/build'
import {
  resetProgress,
  sectionProgress,
  sectionRanges,
  showSectionProgress,
} from '../src/outline/progress'
import { PDF_ITEMS } from '../src/outline/fixtures'

const built = buildOutline({ kind: 'pdf', items: PDF_ITEMS })
if (built.kind !== 'outline') throw new Error('outline')
const entries = built.entries

describe('section progress (OTL-006)', () => {
  it('gives each section a stretch of the document from its page to the next', () => {
    const ranges = sectionRanges(entries, 100)
    const first = ranges[0]
    expect(first?.from).toBe(0)
    expect(first?.to).toBeCloseTo(0.01)
    expect(ranges[ranges.length - 1]?.to).toBe(1)
    expect(sectionRanges(entries, 0)).toEqual([])
  })

  it('computes how much of each section is behind the reader, on device', () => {
    const progress = sectionProgress(entries, 100, 13)
    const chapterOne = entries.find((e) => e.title === 'Chapter one')
    const notes = entries.find((e) => e.title === 'Notes')
    expect(progress.find((p) => p.id === chapterOne?.id)?.percent).toBeGreaterThan(0)
    expect(progress.find((p) => p.id === notes?.id)?.percent).toBe(0)
    expect(progress.every((p) => p.percent >= 0 && p.percent <= 100)).toBe(true)
  })

  it('is hidden when turned off and absent for an ink page', () => {
    expect(showSectionProgress({ hidden: false, ink: false })).toBe(true)
    expect(showSectionProgress({ hidden: true, ink: false })).toBe(false)
    expect(showSectionProgress({ hidden: false, ink: true })).toBe(false)
  })

  it('resets on request', () => {
    expect(resetProgress()).toEqual([])
  })
})
