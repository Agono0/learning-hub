/**
 * #4733, the caret half: a click on a block inside a column edits that block, not the container.
 *
 * `activate` takes an optional offset inside the block's own source (contract.ts), and ColumnsBlock
 * passes the offset of the nested line that was clicked, so the editor puts the caret on that line
 * instead of at the end of the column list. A click on one of the block's own controls - a table
 * cell, a task checkbox - is not a request to move the caret and must not be read as one, or the
 * control loses the click it was handling.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { parseColumns } from '@learning-hub/core/blocks/columns'
import ColumnsBlock from '../../src/components/pages/editor/renderers/ColumnsBlock'
import { editorRenderers } from '../../src/components/pages/editor/renderers'
import type { BlockRenderProps } from '../../src/components/pages/editor/contract'

const COLUMNS = [
  '<!--lh:block {"type":"column_list","props":{}}-->',
  '  <!--lh:block {"type":"column","props":{"ratio":0.5}}-->',
  '    - [ ] pay rent',
  '  <!--lh:block {"type":"column","props":{"ratio":0.5}}-->',
  '    Note in the right column',
].join('\n')

/** A column holding a nested table, so a click on one of its cells can be checked. */
const WITH_TABLE = [
  '<!--lh:block {"type":"column_list","props":{}}-->',
  '  <!--lh:block {"type":"column","props":{"ratio":0.5}}-->',
  '    | a | b |',
  '    | --- | --- |',
  '    | 1 | 2 |',
  '  <!--lh:block {"type":"column","props":{"ratio":0.5}}-->',
  '    Note in the right column',
].join('\n')

function renderColumns(source: string) {
  const activate = vi.fn()
  const { container } = render(
    <ColumnsBlock
      source={source}
      dir="ltr"
      meta={{ kind: 'columns', columns: parseColumns(source)!.columns } as BlockRenderProps['meta']}
      activate={activate}
      readOnly={false}
      setSource={vi.fn()}
      renderers={editorRenderers}
    />,
  )
  return { activate, container }
}

afterEach(cleanup)

describe('a click inside a column', () => {
  it('asks for the caret on the block that was clicked, not at the end of the list', () => {
    const { activate } = renderColumns(COLUMNS)

    fireEvent.mouseDown(screen.getByText('Note in the right column'))

    expect(activate).toHaveBeenCalledTimes(1)
    const at = activate.mock.calls[0]![0] as number
    expect(typeof at).toBe('number')
    // The offset is in the column list's own source, which is what the editor adds to the start of
    // the block: it has to land on the paragraph's first character.
    expect(COLUMNS.slice(at).startsWith('Note in the right column')).toBe(true)
  })

  it('leaves a click on the block’s own control to that control', () => {
    const { activate, container } = renderColumns(WITH_TABLE)

    fireEvent.mouseDown(container.querySelector('table input')!)

    expect(activate).not.toHaveBeenCalled()
  })

  it('leaves a click on a task checkbox to the checkbox', () => {
    const { activate } = renderColumns(COLUMNS)

    fireEvent.mouseDown(screen.getByRole('checkbox'))

    expect(activate).not.toHaveBeenCalled()
  })
})
