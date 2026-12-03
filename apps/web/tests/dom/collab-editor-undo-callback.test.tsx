/**
 * COL-010 rule 4: remote operations never enter the local undo stack, so a co-editing host needs
 * to be told which undo steps were the person's own. This test drives the real editor: a local
 * edit reports one step, a burst of typing folds into the same step, a value arriving from outside
 * and a read-only page report nothing, and `undoTo` puts the document back without reporting a
 * step of its own.
 */
import React, { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { LivePreviewEditor } from '../../src/components/pages/editor/LivePreviewEditor'
import type {
  LivePreviewEditorHandle,
  LocalUndoStep,
} from '../../src/components/pages/editor/contract'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const setup = (value: string, readOnly = false) => {
  const onChange = vi.fn()
  const onLocalUndoStep = vi.fn<(step: LocalUndoStep) => void>()
  const editorRef = createRef<LivePreviewEditorHandle>()
  const utils = render(
    <LivePreviewEditor
      value={value}
      onChange={onChange}
      onLocalUndoStep={onLocalUndoStep}
      editorRef={editorRef}
      label="Page body"
      readOnly={readOnly}
    />,
  )
  return { ...utils, onChange, onLocalUndoStep, editorRef }
}

describe('local undo steps reported to a co-editing host', () => {
  it('reports one step for a local edit, with the block text before and after', () => {
    const { onLocalUndoStep, onChange } = setup('Hello world')
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Hello there' } })
    expect(onChange).toHaveBeenCalledWith('Hello there')
    expect(onLocalUndoStep).toHaveBeenCalledTimes(1)
    expect(onLocalUndoStep.mock.calls[0][0]).toMatchObject({
      blockId: 'block-0',
      before: 'Hello world',
      after: 'Hello there',
    })
    expect(typeof onLocalUndoStep.mock.calls[0][0].id).toBe('string')
    expect(typeof onLocalUndoStep.mock.calls[0][0].at).toBe('number')
  })

  it('folds a burst of typing into the same step id with a longer after', () => {
    const { onLocalUndoStep } = setup('Hello world')
    const box = screen.getByRole('textbox')
    fireEvent.change(box, { target: { value: 'Hello there' } })
    fireEvent.change(box, { target: { value: 'Hello there!' } })
    expect(onLocalUndoStep).toHaveBeenCalledTimes(2)
    const [first, second] = onLocalUndoStep.mock.calls.map((c) => c[0])
    expect(second.id).toBe(first.id)
    expect(first.after).toBe('Hello there')
    expect(second.after).toBe('Hello there!')
    expect(second.before).toBe('Hello world')
  })

  it('reports nothing for a value that arrived from outside', () => {
    const { onLocalUndoStep, rerender, onChange } = setup('Hello world')
    rerender(
      <LivePreviewEditor
        value="A remote edit"
        onChange={onChange}
        onLocalUndoStep={onLocalUndoStep}
        label="Page body"
      />,
    )
    expect(onLocalUndoStep).not.toHaveBeenCalled()
  })

  it('reports nothing on a read-only page', () => {
    const { onLocalUndoStep } = setup('Hello world', true)
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(onLocalUndoStep).not.toHaveBeenCalled()
  })

  it('undoTo puts the document back before a step and reports no new step', () => {
    vi.useFakeTimers()
    const { onLocalUndoStep, onChange, editorRef } = setup('Hello world')
    const box = screen.getByRole('textbox')
    fireEvent.change(box, { target: { value: 'Hello there' } })
    const firstId = onLocalUndoStep.mock.calls[0][0].id
    vi.advanceTimersByTime(1000)
    fireEvent.change(box, { target: { value: 'Hello there!' } })
    expect(onLocalUndoStep).toHaveBeenCalledTimes(2)
    expect(onLocalUndoStep.mock.calls[1][0].id).not.toBe(firstId)

    onChange.mockClear()
    let ok = false
    act(() => {
      ok = editorRef.current?.undoTo?.(firstId) ?? false
    })
    expect(ok).toBe(true)
    expect(onChange).toHaveBeenCalledWith('Hello world')
    expect(onLocalUndoStep).toHaveBeenCalledTimes(2)
  })

  it('undoTo refuses an unknown id', () => {
    const { editorRef } = setup('Hello world')
    let ok = true
    act(() => {
      ok = editorRef.current?.undoTo?.('step-does-not-exist') ?? true
    })
    expect(ok).toBe(false)
  })
})
