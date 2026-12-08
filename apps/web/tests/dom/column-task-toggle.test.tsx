/**
 * #4733 acceptance: a task checkbox inside a column, and inside a tab, toggles, and the block's
 * source changes by exactly that one character.
 *
 * On main the nested segment is handed `readOnly` and a do-nothing `setText`, so the click lands on
 * a disabled input and nothing is written: these cases fail there and pass once the nested write
 * path exists. Since #4733's ruling the nested render also gets the page's own read-only state, so a
 * block inside a column edits itself rather than the container: the last case holds that half - its
 * own controls are live on an editable page, and off, with nothing to click, on a read-only one.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { parseColumns } from '@learning-hub/core/blocks/columns'
import { parseTabs } from '@learning-hub/core/blocks/tabs'
import ColumnsBlock from '../../src/components/pages/editor/renderers/ColumnsBlock'
import TabsBlock from '../../src/components/pages/editor/renderers/TabsBlock'
import { editorRenderers } from '../../src/components/pages/editor/renderers'
import type { BlockRenderProps } from '../../src/components/pages/editor/contract'

const COLUMNS = [
  '<!--lh:block {"type":"column_list","props":{}}-->',
  '  <!--lh:block {"type":"column","props":{"ratio":0.5}}-->',
  '    - [ ] pay rent',
  '  <!--lh:block {"type":"column","props":{"ratio":0.5}}-->',
  '    Note in the right column',
].join('\n')

const TABS = [
  '<!--lh:block {"type":"tabs","props":{}}-->',
  '  <!--lh:block {"type":"tab","props":{"label":"One"}}-->',
  '    - [ ] pay rent',
  '  <!--lh:block {"type":"tab","props":{"label":"Two"}}-->',
  '    Note in the second tab',
].join('\n')

/** A column body with a nested callout and a nested table, to show nothing else turned editable. */
const MIXED = [
  '<!--lh:block {"type":"column_list","props":{}}-->',
  '  <!--lh:block {"type":"column","props":{"ratio":0.5}}-->',
  '    - [ ] pay rent',
  '',
  '    > [!note] Read this',
  '    > quoted body',
  '  <!--lh:block {"type":"column","props":{"ratio":0.5}}-->',
  '    | a | b |',
  '    | --- | --- |',
  '    | 1 | 2 |',
].join('\n')

/** Every position where two strings disagree. The acceptance is exactly one. */
function diff(a: string, b: string): { at: number; from: string; to: string }[] {
  const out: { at: number; from: string; to: string }[] = []
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    if (a[i] !== b[i]) out.push({ at: i, from: a[i] ?? '', to: b[i] ?? '' })
  }
  return out
}

function renderColumns(source: string, readOnly = false) {
  const setSource = vi.fn()
  const meta: BlockRenderProps['meta'] = { kind: 'columns', columns: parseColumns(source)!.columns }
  render(
    <ColumnsBlock
      source={source}
      dir="ltr"
      meta={meta}
      activate={() => {}}
      readOnly={readOnly}
      setSource={setSource}
      renderers={editorRenderers}
    />,
  )
  return setSource
}

beforeEach(() => {
  window.localStorage.clear()
})
afterEach(cleanup)

describe('a task inside a column', () => {
  it('toggles, and the block source differs by exactly one character', async () => {
    const user = userEvent.setup()
    const setSource = renderColumns(COLUMNS)
    const box = screen.getByRole('checkbox') as HTMLInputElement
    expect(box.disabled).toBe(false)
    await user.click(box)
    expect(setSource).toHaveBeenCalledTimes(1)
    const next = setSource.mock.calls[0]![0] as string
    expect(diff(COLUMNS, next)).toEqual([{ at: COLUMNS.indexOf('[ ]') + 1, from: ' ', to: 'x' }])
    expect(next).toBe(COLUMNS.replace('- [ ] pay rent', '- [x] pay rent'))
  })

  it('writes nothing on a read-only page, and the checkbox stays disabled', async () => {
    const user = userEvent.setup()
    const setSource = renderColumns(COLUMNS, true)
    const box = screen.getByRole('checkbox') as HTMLInputElement
    expect(box.disabled).toBe(true)
    await user.click(box)
    expect(setSource).not.toHaveBeenCalled()
  })

  it('gives a nested block its own controls on an editable page, and none on a read-only one', () => {
    const editable = render(
      <ColumnsBlock
        source={MIXED}
        dir="ltr"
        meta={{ kind: 'columns', columns: parseColumns(MIXED)!.columns }}
        activate={() => {}}
        readOnly={false}
        setSource={vi.fn()}
        renderers={editorRenderers}
      />,
    )
    // The callout is still drawn as a callout, and the nested table is a cell editor now rather
    // than a preview: a block inside a column edits itself, not the container.
    expect(screen.getByRole('note')).toBeTruthy()
    expect(editable.container.querySelectorAll('table input').length).toBeGreaterThan(0)
    cleanup()

    const readOnlyPage = render(
      <ColumnsBlock
        source={MIXED}
        dir="ltr"
        meta={{ kind: 'columns', columns: parseColumns(MIXED)!.columns }}
        activate={() => {}}
        readOnly
        setSource={vi.fn()}
        renderers={editorRenderers}
      />,
    )
    // Nothing in the column is a control any more: the table is a plain table and the only input
    // left is the task checkbox, disabled.
    expect(readOnlyPage.container.querySelector('table')).not.toBeNull()
    expect(readOnlyPage.container.querySelectorAll('table input')).toHaveLength(0)
    const inputs = readOnlyPage.container.querySelectorAll('input')
    expect(inputs).toHaveLength(1)
    expect((inputs[0] as HTMLInputElement).disabled).toBe(true)
  })
})

describe('a task inside a tab', () => {
  it('toggles, and the block source differs by exactly one character', async () => {
    const user = userEvent.setup()
    const setSource = vi.fn()
    render(
      <TabsBlock
        source={TABS}
        dir="ltr"
        meta={{ kind: 'tabs', tabs: parseTabs(TABS)!.tabs }}
        activate={() => {}}
        readOnly={false}
        setSource={setSource}
        renderers={editorRenderers}
      />,
    )
    const box = screen.getByRole('checkbox') as HTMLInputElement
    expect(box.disabled).toBe(false)
    await user.click(box)
    expect(setSource).toHaveBeenCalledTimes(1)
    const next = setSource.mock.calls[0]![0] as string
    expect(diff(TABS, next)).toEqual([{ at: TABS.indexOf('[ ]') + 1, from: ' ', to: 'x' }])
    expect(next).toBe(TABS.replace('- [ ] pay rent', '- [x] pay rent'))
  })
})
