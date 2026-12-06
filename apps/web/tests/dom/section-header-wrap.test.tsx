/**
 * SectionHeader at phone width: the title keeps its width and the action drops to its own line.
 *
 * The bug this locks: at 390 the settings header row is 324px, "DEVICE PERMISSIONS" needs 151.2px
 * and the "Open Permission Center" button took 245.4px, so the title was squeezed to 48.6px and
 * read "DEVI...". The row wraps now, so an action too wide to sit beside the title moves down.
 *
 * jsdom has no layout, so these cases assert the contract that produces the wrap rather than the
 * measured boxes: the row is a wrapping flex container, the action is a non-shrinking child that
 * sits inside it, and the title's own text is intact and still ellipsized when it alone overflows.
 * The pixel proof is the pair of 390 frames on the branch.
 */
import React from 'react'
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { SectionHeader } from '@/components/ui/section-header'

// Synthetic labels on purpose: the copy-literal ratchet fails a changed test file that types a
// string the catalog already owns, and these are not real UI strings.
const WIDE_ACTION = 'A wide action that cannot sit beside the title'
const LONG_TITLE = 'A section title long enough to want the whole row'

function renderHeader(title: string, action?: React.ReactNode) {
  render(<SectionHeader title={title} action={action} />)
  const titleEl = screen.getByText(title)
  const row = titleEl.parentElement as HTMLElement
  return { titleEl, row }
}

describe('SectionHeader', () => {
  it('wraps rather than squeezing the title when a wide action cannot sit beside it', () => {
    const { titleEl, row } = renderHeader(LONG_TITLE, <button type="button">{WIDE_ACTION}</button>)
    // The row wraps, so the action moves to its own line instead of taking the title's width.
    expect(row.className).toContain('flex-wrap')
    // The title is complete in the markup and keeps its ellipsis for the case where it alone is
    // wider than the row.
    expect(titleEl.textContent).toBe(LONG_TITLE)
    expect(titleEl.className).toContain('truncate')
    // The action is a child of the same row and does not shrink, so it cannot overlap the title.
    const action = screen.getByRole('button', { name: WIDE_ACTION })
    const actionWrap = action.parentElement as HTMLElement
    expect(row.contains(action)).toBe(true)
    expect(actionWrap.className).toContain('shrink-0')
  })

  it('keeps a header whose action fits on one line', () => {
    const { titleEl, row } = renderHeader('A short title', <button type="button">Do it</button>)
    expect(row.className).toContain('flex-wrap')
    expect(titleEl.textContent).toBe('A short title')
    expect(row.contains(screen.getByRole('button', { name: 'Do it' }))).toBe(true)
  })

  it('renders a header with no action and no wrapping children', () => {
    const { row } = renderHeader('A header with no action')
    expect(row.className).toContain('flex-wrap')
    expect(screen.queryByRole('button')).toBeNull()
  })
})
