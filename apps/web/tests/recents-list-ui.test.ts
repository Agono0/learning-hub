/**
 * Recent pages section (spec 04 PGS-271): only pages the person can still see are listed, each row
 * has a remove action named after the page, and an empty list renders nothing.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { RecentsList } from '@/components/pages/RecentsList'
import { createTranslator } from '@learning-hub/core/i18n'

const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`
const { t } = createTranslator('en')

const render = (
  recents: { id: string; openedAt: number }[],
  pages: { id: string; title: string }[],
) =>
  renderToStaticMarkup(
    React.createElement(RecentsList, {
      recents,
      pages,
      classes: 'c',
      onChange: () => undefined,
      onOpen: () => undefined,
      tr: t,
    }),
  )

describe('RecentsList', () => {
  it('lists only visible pages and names each remove action', () => {
    const html = render(
      [
        { id: id(2), openedAt: 2 },
        { id: id(3), openedAt: 1 },
      ],
      [{ id: id(2), title: 'Algebra notes' }],
    )
    expect(html).toContain('Algebra notes')
    expect(html).toContain('aria-label="Remove Algebra notes from recent pages"')
    expect(html).toContain('Clear recent pages')
    expect(html.match(/aria-label="Remove /g)).toHaveLength(1)
  })
  it('renders nothing when no recent page is visible', () => {
    expect(render([{ id: id(3), openedAt: 1 }], [{ id: id(2), title: 'Other' }])).toBe('')
  })
})
