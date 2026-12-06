import { describe, expect, it } from 'vitest'
import {
  REVIEWER_COLORS,
  addReviewer,
  attribute,
  colorLabelKey,
  displayedAuthor,
  pickColor,
  renameReviewer,
  type Reviewer,
} from '../src/reading/reviewers'

describe('reviewers', () => {
  it('refuses a guest with no name instead of drawing one', () => {
    expect(addReviewer([], { id: 'g1', name: 'Guest', guest: true })).toEqual({
      ok: false,
      reason: 'unnamed-guest',
    })
  })

  it('refuses an empty name', () => {
    expect(addReviewer([], { id: 'a', name: '   ' })).toEqual({ ok: false, reason: 'empty-name' })
  })

  it('refuses a second reviewer with the same id', () => {
    const first = addReviewer([], { id: 'a', name: 'Mona' })
    if (!first.ok) throw new Error(first.reason)
    expect(addReviewer(first.reviewers, { id: 'a', name: 'Mona again' })).toEqual({
      ok: false,
      reason: 'duplicate-id',
    })
  })

  it('gives the next reviewer the color used least', () => {
    const one = addReviewer([], { id: 'a', name: 'Mona' })
    if (!one.ok) throw new Error(one.reason)
    const two = addReviewer(one.reviewers, { id: 'b', name: 'Yara' })
    if (!two.ok) throw new Error(two.reason)
    expect(two.reviewer.color).toBe(REVIEWER_COLORS[1])
    expect(pickColor(two.reviewers)).toBe(REVIEWER_COLORS[2])
  })

  it('cycles the palette once every color has a reviewer', () => {
    let reviewers: Reviewer[] = []
    for (let index = 0; index < REVIEWER_COLORS.length; index += 1) {
      const result = addReviewer(reviewers, { id: `r${index}`, name: `R ${index}` })
      if (!result.ok) throw new Error(result.reason)
      reviewers = result.reviewers
    }
    expect(reviewers.map((reviewer) => reviewer.color)).toEqual([...REVIEWER_COLORS])
    const ninth = addReviewer(reviewers, { id: 'r9', name: 'R 9' })
    if (!ninth.ok) throw new Error(ninth.reason)
    expect(ninth.reviewer.color).toBe(REVIEWER_COLORS[0])
  })

  it('labels the color in words, so the swatch is never the only signal', () => {
    expect(colorLabelKey('teal')).toBe('review.reviewer.color.teal')
  })

  it('renames the reviewer for future marks and leaves the marks already written alone', () => {
    const added = addReviewer([], { id: 'a', name: 'Mona' })
    if (!added.ok) throw new Error(added.reason)
    const written = attribute(added.reviewer)
    const renamed = renameReviewer(added.reviewers, 'a', 'Mona Abdelrahman')
    if (!renamed.ok) throw new Error(renamed.reason)
    const nextMark = attribute(renamed.reviewers[0])
    expect(written.name).toBe('Mona')
    expect(nextMark.name).toBe('Mona Abdelrahman')
  })

  it('refuses a rename that would leave no name, and one for an unknown reviewer', () => {
    const added = addReviewer([], { id: 'a', name: 'Mona' })
    if (!added.ok) throw new Error(added.reason)
    expect(renameReviewer(added.reviewers, 'a', ' ')).toEqual({ ok: false, reason: 'empty-name' })
    expect(renameReviewer(added.reviewers, 'zz', 'Name')).toEqual({
      ok: false,
      reason: 'unknown-reviewer',
    })
  })

  it('shows the name in a shared review and only the color in a private one', () => {
    const author = { reviewerId: 'a', name: 'Mona', color: 'teal' as const }
    expect(displayedAuthor(author, { shared: true })).toMatchObject({ name: 'Mona' })
    expect(displayedAuthor(author, { shared: false })).toMatchObject({
      name: null,
      color: 'teal',
      colorLabel: 'review.reviewer.color.teal',
    })
  })
})
