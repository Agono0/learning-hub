/**
 * TabsBlock: removing a tab moves its content into the neighbouring tab and the document has no
 * undo, so the question comes first.
 *
 * It used to be `window.confirm` (design law §2 law 4: no browser-native confirm), which is also
 * why the design-laws gate was red on main. The gate can only see that the call is gone; these
 * cases see the behaviour: nothing is written on the first click, Cancel writes nothing, and the
 * confirm button writes exactly once.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { removeTab, serializeTabs } from '@learning-hub/core/blocks/tabs'
import TabsBlock from '../../src/components/pages/editor/renderers/TabsBlock'
import type { BlockRenderProps } from '../../src/components/pages/editor/contract'

// Three tabs: the remove button is disabled at TABS_MIN (2), so a two-tab block cannot be asked
// the question at all.
const SOURCE = serializeTabs([
  { label: 'Brew', body: 'first body' },
  { label: 'Notes', body: 'second body' },
  { label: 'Extra', body: '' },
])

const meta: BlockRenderProps['meta'] = {
  kind: 'tabs',
  tabs: [
    { label: 'Brew', body: 'first body' },
    { label: 'Notes', body: 'second body' },
    { label: 'Extra', body: '' },
  ],
}

function renderBlock() {
  const setSource = vi.fn()
  render(
    <TabsBlock
      source={SOURCE}
      dir="ltr"
      meta={meta}
      activate={() => {}}
      readOnly={false}
      setSource={setSource}
      renderers={null}
    />,
  )
  return setSource
}

beforeEach(() => {
  window.localStorage.clear()
})
afterEach(cleanup)

describe('TabsBlock removing a tab', () => {
  it('asks first, and removes exactly once when the question is answered yes', async () => {
    const user = userEvent.setup()
    const setSource = renderBlock()

    await user.click(await screen.findByRole('button', { name: 'Remove tab Brew' }))

    const dialog = await screen.findByRole('alertdialog')
    expect(setSource).not.toHaveBeenCalled()
    expect(dialog.textContent).toContain('Remove the tab "Brew"?')

    // The trigger behind the dialog carries a similar name, so the confirm is scoped to it.
    await user.click(within(dialog).getByRole('button', { name: 'Remove tab Brew' }))

    await waitFor(() => expect(setSource).toHaveBeenCalledTimes(1))
    expect(setSource).toHaveBeenCalledWith(removeTab(SOURCE, 0))
  })

  it('keeps the tab when the person backs out', async () => {
    const user = userEvent.setup()
    const setSource = renderBlock()

    await user.click(await screen.findByRole('button', { name: 'Remove tab Brew' }))
    const dialog = await screen.findByRole('alertdialog')

    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))

    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(setSource).not.toHaveBeenCalled()
  })
})
