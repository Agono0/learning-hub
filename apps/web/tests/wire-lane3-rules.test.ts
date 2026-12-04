/** Pure pieces added by the #2087 wiring lane: block undo size cap, browser language, snapshot note. */
import { describe, expect, it } from 'vitest'
import type { BlockOp } from '../src/lib/blocks-api'
import { HISTORY_LIMIT, capSteps } from '../src/components/pages/blocks/undo'
import { browserLocale } from '../src/components/settings/BrowserLanguageHint'
import { snapshotScopeLine } from '../src/components/pages/SnapshotScopeNote'

const step = (size: number): BlockOp[] => [
  { kind: 'update', id: 'b1', text: [{ text: 'x'.repeat(size) }] } as unknown as BlockOp,
]

describe('capSteps', () => {
  it('keeps small stacks whole and the count limit still holds', () => {
    const steps = Array.from({ length: HISTORY_LIMIT + 5 }, () => step(10))
    expect(capSteps(steps)).toHaveLength(HISTORY_LIMIT)
  })

  it('drops the oldest steps once the stack outgrows two megabytes, keeping the newest', () => {
    const steps = [step(1_500_000), step(1_500_000), step(100)]
    const kept = capSteps(steps)
    expect(kept[kept.length - 1]).toBe(steps[2])
    expect(kept.length).toBeLessThan(steps.length)
  })

  it('keeps a single oversized step so the last action can be undone', () => {
    const only = [step(3_000_000)]
    expect(capSteps(only)).toEqual(only)
  })
})

describe('browserLocale', () => {
  it('maps regional Arabic to ar and English to en', () => {
    expect(browserLocale(['ar-EG', 'en-US'])).toBe('ar')
    expect(browserLocale(['en-GB'])).toBe('en')
  })

  it('follows the browser order and ignores languages the app does not ship', () => {
    expect(browserLocale(['fr-FR', 'ar-SA'])).toBe('ar')
  })

  it('gives nothing for an empty list', () => {
    expect(browserLocale([])).toBeNull()
  })
})

describe('snapshotScopeLine', () => {
  it('names what a version keeps and what it leaves out, in both languages', () => {
    expect(snapshotScopeLine('en')).toContain('the page body')
    expect(snapshotScopeLine('en')).toContain('comments')
    expect(snapshotScopeLine('ar')).toContain('نص الصفحة')
    expect(snapshotScopeLine('ar')).toContain('التعليقات')
  })
})
