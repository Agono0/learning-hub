/**
 * #4733 acceptance: a task checkbox inside a column, and inside a tab, toggles, and the block's
 * source changes by exactly that one character.
 *
 * On main the nested segment is handed `readOnly` and a do-nothing `setText`, so the click lands on
 * a disabled input and nothing is written: these cases fail there and pass once the nested write
 * path exists. The last case holds the narrow scope: the checkbox is the only control that writes,
 * every other nested renderer stays drawn and non-editable, and a read-only page keeps it disabled.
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

  it('leaves every other nested renderer drawn and non-editable', () => {
    const { container } = render(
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
    // The callout is drawn, and the nested table is a table rather than a cell editor.
    expect(screen.getByRole('note')).toBeTruthy()
    expect(container.querySelector('table')).not.toBeNull()
    // The task checkbox is the only control in the whole block that can write.
    expect(container.querySelectorAll('input, textarea, [contenteditable="true"]')).toHaveLength(1)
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
