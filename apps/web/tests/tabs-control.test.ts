/**
 * Tabs contract (spec 16.77 UIK-002): a labelled tablist, one selected tab, roving tabindex, and the
 * tab-to-panel link through the shared id helpers. Static markup, so the assertions are on what a
 * screen reader receives rather than on internal state.
 *
 * Keyboard movement itself is core's job (handleRovingKey in packages/core/src/a11y/wcag.ts, with
 * its own tests); what this pins is the wiring that was missing: ids and aria-controls.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { tabDomId, tabPanelDomId } from '@/lib/control-a11y'
import { Tabs } from '@/ui/Tabs'

const items = [
  { key: 'due', label: 'Due' },
  { key: 'new', label: 'New' },
  { key: 'done', label: 'Done' },
]

const render = (props: Partial<React.ComponentProps<typeof Tabs>> = {}) =>
  renderToStaticMarkup(
    React.createElement(Tabs, {
      items,
      value: 'new',
      onChange: () => {},
      label: 'Cards',
      ...props,
    } as React.ComponentProps<typeof Tabs>),
  )

const tabs = (html: string): string[] => html.split('role="tab"').slice(1)

describe('tabs', () => {
  it('is a labelled tablist', () => {
    const html = render()
    expect(html).toContain('role="tablist"')
    expect(html).toContain('aria-label="Cards"')
  })

  it('marks exactly the active tab selected, with a roving tabindex', () => {
    const html = render()
    const parts = tabs(html)
    expect(parts).toHaveLength(3)
    expect(parts[0]).toContain('aria-selected="false"')
    expect(parts[1]).toContain('aria-selected="true"')
    expect(parts[1]).toContain('tabindex="0"')
    expect(parts[0]).toContain('tabindex="-1"')
    expect(parts[2]).toContain('tabindex="-1"')
  })

  it('links each tab to its panel when an id prefix is given', () => {
    const html = render({ idPrefix: 'cards' })
    for (const key of ['due', 'new', 'done']) {
      expect(html).toContain(`id="${tabDomId('cards', key)}"`)
      expect(html).toContain(`aria-controls="${tabPanelDomId('cards', key)}"`)
    }
  })

  it('omits the link when no panel carries the ids', () => {
    expect(render()).not.toContain('aria-controls')
  })

  it('keeps a disabled tab with no reason natively disabled', () => {
    const html = render({
      items: [...items.slice(0, 2), { key: 'done', label: 'Done', disabled: true }],
    })
    const done = tabs(html)[2]!
    expect(done).toContain('disabled=""')
    expect(done).not.toContain('aria-disabled')
    expect(done).toContain('tabindex="-1"')
    expect(done).toContain('aria-selected="false"')
  })

  it('keeps a disabled tab with a reason focusable and says why', () => {
    const html = render({
      items: [
        ...items.slice(0, 2),
        { key: 'done', label: 'Done', disabled: true, disabledReason: 'No cards are done yet.' },
      ],
    })
    const done = tabs(html)[2]!
    // Adopted from a spec proposal: focusable with aria-disabled, and the reason is the description.
    expect(done).not.toContain('disabled=""')
    expect(done).toContain('aria-disabled="true"')
    expect(done).toContain('aria-describedby=')
    expect(done).toContain('No cards are done yet.')
    expect(done).toContain('aria-selected="false"')
  })
})
