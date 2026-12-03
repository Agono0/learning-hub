/**
 * The address panel (spec 04 PGS-364 to PGS-366): the live address, the field that sets a new one,
 * and the older addresses that still land on the page.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { PageSlugView, pagePath, type SlugRow } from '../src/components/pages/PageSlugPanel'
import { createTranslator } from '@learning-hub/core/i18n/index'
const en = createTranslator('en').t

const noop = () => {}
const row = (over: Partial<SlugRow> = {}): SlugRow => ({
  slug: 'meeting-notes',
  createdAt: Date.UTC(2027, 2, 1, 9, 0, 0),
  retiredAt: null,
  ...over,
})

const render = (props: Partial<React.ComponentProps<typeof PageSlugView>> = {}) =>
  renderToStaticMarkup(
    React.createElement(PageSlugView, {
      slugs: [row()],
      pageId: 'page-1',
      draft: '',
      onDraftChange: noop,
      onSave: noop,
      onUseTitle: noop,
      notice: null,
      ...props,
    }),
  )

describe('page address panel', () => {
  it('shows where the page opens', () => {
    expect(render()).toContain('Opens at /p/meeting-notes')
  })

  it('falls back to the page id when there is no address', () => {
    const html = render({ slugs: [] })
    expect(html).toContain(en('slug.none'))
    expect(pagePath(null, 'page-1')).toBe('/p/page-1')
  })

  it('lists the older addresses as redirects', () => {
    const html = render({
      slugs: [row({ slug: 'older', retiredAt: Date.UTC(2027, 1, 1) }), row()],
    })
    expect(html).toContain('Older addresses that still land here')
    expect(html).toContain('older redirects here')
    expect(html).toContain('Opens at /p/meeting-notes')
  })

  it('offers the field, the save and the title action', () => {
    const html = render()
    expect(html).toContain('address-for-this-page')
    expect(html).toContain('Save the address')
    expect(html).toContain('Use the title')
  })

  it('reports what the save did', () => {
    expect(render({ notice: 'The address is now /p/new-one.' })).toContain(
      'The address is now /p/new-one.',
    )
  })
})
