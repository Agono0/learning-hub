/**
 * The collection panel (MKT-1400): the owner's order kept, one install per theme and no install-all, and
 * the empty state.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'
import { CollectionPanel, type CollectionRowView } from '../src/components/themes/CollectionPanel'

const t = createTranslator('en')
const noop = () => {}

const row: CollectionRowView = {
  id: 'col_1',
  title: 'Quiet studio',
  description: 'Three themes for a quiet room',
  itemCount: 3,
  themeIds: ['calm', 'paper', 'ink'],
  installs: 4,
}

const render = (props: Partial<React.ComponentProps<typeof CollectionPanel>> = {}) =>
  renderToStaticMarkup(
    React.createElement(CollectionPanel, {
      collections: [row],
      busy: false,
      onInstall: noop,
      t,
      ...props,
    }),
  )

describe('collection panel', () => {
  it('shows the collection with its count and installs', () => {
    const html = render()
    expect(html).toContain('Quiet studio')
    expect(html).toContain('Three themes for a quiet room')
    expect(html).toContain('3 themes · installed 4 times')
  })

  it('keeps the order the owner set', () => {
    const html = render()
    expect(html.indexOf('calm')).toBeLessThan(html.indexOf('paper'))
    expect(html.indexOf('paper')).toBeLessThan(html.indexOf('ink'))
  })

  it('offers one install per theme and no install-all', () => {
    const html = render()
    expect(html.match(/Install this one/g)).toHaveLength(3)
    expect(html.toLowerCase()).not.toContain('install all')
  })

  it('says when there is nothing yet', () => {
    expect(render({ collections: [] })).toContain('No collections yet.')
  })

  it('writes the Arabic counts in the form each number takes', () => {
    const arabic = createTranslator('ar')
    // The isolates are the product's: a test about wording compares the words (helpers strip them).
    const one = stripIsolates(
      render({ collections: [{ ...row, itemCount: 1, installs: 1 }], t: arabic }),
    )
    expect(one).toContain('قالب واحد')
    expect(one).toContain('ثُبِّتت مرة واحدة')
    const three = stripIsolates(render({ t: arabic }))
    expect(three).toContain('3 قوالب')
    expect(three).toContain('ثُبِّتت 4 مرات')
  })
})
