/**
 * The active tab survives a remount (BLK-270).
 *
 * The active tab is view state: it is never written into the document, so it used to live only in
 * `useState` and a remount - a route change, a parent re-render with a new key - put every block
 * back on its first tab. It is remembered per reader the same way a toggle's open state is, and a
 * remembered index that no longer fits the block falls back to the first tab.
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { TabsBlock, TABS_VIEW_STORAGE_KEY } from '@/components/pages/editor/renderers/TabsBlock'
import type { BlockRenderProps } from '@/components/pages/editor/contract'

beforeEach(() => window.localStorage.removeItem(TABS_VIEW_STORAGE_KEY))
afterEach(() => {
  cleanup()
  window.localStorage.removeItem(TABS_VIEW_STORAGE_KEY)
})

const meta: BlockRenderProps['meta'] = {
  kind: 'tabs',
  tabs: [
    { label: 'Brew', body: 'pour **slowly**' },
    { label: 'Notes', body: 'first note' },
    { label: 'Sources', body: 'a link' },
  ],
}

function draw() {
  return render(
    <TabsBlock source="" dir="ltr" meta={meta} activate={() => {}} readOnly renderers={null} />,
  )
}

const selected = () =>
  screen.getAllByRole('tab').findIndex((tab) => tab.getAttribute('aria-selected') === 'true')

describe('the active tab is remembered per block', () => {
  it('reopens on the tab the reader left, not on the first', () => {
    const first = draw()
    fireEvent.click(screen.getByRole('tab', { name: 'Sources' }))
    expect(selected()).toBe(2)
    first.unmount()

    draw()
    expect(selected()).toBe(2)
  })

  it('falls back to the first tab when the remembered index no longer fits', () => {
    window.localStorage.setItem(
      TABS_VIEW_STORAGE_KEY,
      JSON.stringify({ 'brew\u0000notes\u0000sources': 7 }),
    )
    draw()
    expect(selected()).toBe(0)
  })

  it('does not overwrite a remembered tab on first render', () => {
    window.localStorage.setItem(
      TABS_VIEW_STORAGE_KEY,
      JSON.stringify({ 'brew\u0000notes\u0000sources': 1 }),
    )
    draw()
    expect(selected()).toBe(1)
    expect(JSON.parse(window.localStorage.getItem(TABS_VIEW_STORAGE_KEY)!)).toEqual({
      'brew\u0000notes\u0000sources': 1,
    })
  })
})
