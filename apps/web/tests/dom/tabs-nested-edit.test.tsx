/**
 * #4733 for tabs, the same two pieces as columns: a block inside a tab edits itself, and a click on
 * it asks for the caret on its own line.
 *
 * The difference from a column is the container: a tab's block already stops every mousedown at its
 * root, so before this a click inside a panel did nothing at all rather than activating the block
 * around it. These cases pin what it does now - the caret offset travels through `activate`, and a
 * click on one of the block's own controls is not read as a request to move the caret.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { parseTabs } from '@learning-hub/core/blocks/tabs'
import TabsBlock from '../../src/components/pages/editor/renderers/TabsBlock'
import { editorRenderers } from '../../src/components/pages/editor/renderers'
import type { BlockRenderProps } from '../../src/components/pages/editor/contract'

const TABS = [
  '<!--lh:block {"type":"tabs","props":{}}-->',
  '  <!--lh:block {"type":"tab","props":{"label":"One"}}-->',
  '    Note in the first tab',
  '  <!--lh:block {"type":"tab","props":{"label":"Two"}}-->',
  '    Note in the second tab',
].join('\n')

/** A tab holding a nested table, so a click on one of its cells can be checked. */
const WITH_TABLE = [
  '<!--lh:block {"type":"tabs","props":{}}-->',
  '  <!--lh:block {"type":"tab","props":{"label":"One"}}-->',
  '    | a | b |',
  '    | --- | --- |',
  '    | 1 | 2 |',
  '  <!--lh:block {"type":"tab","props":{"label":"Two"}}-->',
  '    Note in the second tab',
].join('\n')

function renderTabs(source: string, readOnly = false) {
  const activate = vi.fn()
  const { container } = render(
    <TabsBlock
      source={source}
      dir="ltr"
      meta={{ kind: 'tabs', tabs: parseTabs(source)!.tabs } as BlockRenderProps['meta']}
      activate={activate}
      readOnly={readOnly}
      setSource={vi.fn()}
      renderers={editorRenderers}
    />,
  )
  return { activate, container }
}

afterEach(cleanup)

describe('a click inside a tab', () => {
  it('asks for the caret on the block that was clicked, not at the end of the block', () => {
    const { activate } = renderTabs(TABS)

    fireEvent.mouseDown(screen.getByText('Note in the first tab'))

    expect(activate).toHaveBeenCalledTimes(1)
    const at = activate.mock.calls[0]![0] as number
    expect(typeof at).toBe('number')
    // The offset is in the tabs block's own source, which the editor adds to the block's start.
    expect(TABS.slice(at).startsWith('Note in the first tab')).toBe(true)
  })

  it('leaves a click on the block’s own control to that control', () => {
    const { activate, container } = renderTabs(WITH_TABLE)

    fireEvent.mouseDown(container.querySelector('table input')!)

    expect(activate).not.toHaveBeenCalled()
  })
})

describe('a block inside a tab, editable and not', () => {
  it('gives the nested table its cell editors on an editable page', () => {
    const { container } = renderTabs(WITH_TABLE)

    expect(container.querySelectorAll('table input').length).toBeGreaterThan(0)
  })

  it('draws a plain table, with no control in the panel, on a read-only page', () => {
    const { container } = renderTabs(WITH_TABLE, true)

    expect(container.querySelector('table')).not.toBeNull()
    expect(container.querySelectorAll('table input')).toHaveLength(0)
    expect(container.querySelectorAll('input, textarea, [contenteditable="true"]')).toHaveLength(0)
  })
})
