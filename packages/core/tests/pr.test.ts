/** @file packages/core/tests/pr.test.ts — the accessibility checklist (MNT-003). */
import { describe, expect, it } from 'vitest'
import {
  PR_CHECKLIST,
  autoComment,
  checklistNeedsUpdate,
  hasRequiredLinks,
  requiredItems,
} from '../src/maint/pr'

describe('PR_CHECKLIST', () => {
  it('covers keyboard, names, focus, rtl, contrast and snapshots', () => {
    expect(PR_CHECKLIST.map((item) => item.id)).toEqual(
      expect.arrayContaining(['keyboard', 'names', 'focus', 'rtl', 'contrast', 'snapshots']),
    )
  })

  it('keeps the screenshot item advisory and the rest required', () => {
    expect(requiredItems().map((item) => item.id)).not.toContain('screenshots')
    expect(requiredItems().length).toBeGreaterThanOrEqual(6)
  })
})

describe('hasRequiredLinks', () => {
  it('wants a spec reference and an issue link', () => {
    expect(hasRequiredLinks('Spec 16.68 MNT-003\n\nCloses #42')).toBe(true)
    expect(hasRequiredLinks('Spec 16.68')).toBe(false)
    expect(hasRequiredLinks('Closes #42')).toBe(false)
    expect(hasRequiredLinks('see https://example.test/x\n\nFixes #7')).toBe(true)
  })
})

describe('autoComment', () => {
  it('renders the checklist as markdown boxes', () => {
    const comment = autoComment()
    expect(comment).toContain('- [ ] keyboard')
    expect(comment.split('\n')).toHaveLength(PR_CHECKLIST.length + 1)
  })
})

describe('checklistNeedsUpdate', () => {
  it('asks for a review after half a year', () => {
    expect(checklistNeedsUpdate(30)).toBe(false)
    expect(checklistNeedsUpdate(181)).toBe(true)
  })
})
