/**
 * Clear all on /ink is one press that used to be unrecoverable: the page emptied its own list,
 * remounted the pad and flushed the removals, so the pad's editor history - the only undo the page
 * has - was thrown away with the strokes.
 *
 * The fix routes the press through the pad's own editor, where `clear` is already one history step.
 * The first test drives that through the public handle: clear, then the pad's Undo button (the same
 * reducer action Ctrl/Cmd+Z dispatches) puts the stroke back. The second reads the page, because the
 * defect was in how the page cleared, not in what the pad could do.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'

import { LEGACY_EN } from '@learning-hub/core/i18n/catalogs/legacy-en'
import type { InkStroke } from '@learning-hub/core/ink/index'
import { VectorInkPad, type VectorInkPadHandle } from '../../src/ui/VectorInkPad'

const STROKE: InkStroke = {
  id: 's-1',
  kind: 'pen',
  color: '#111111',
  width: 3,
  points: [
    { x: 10, y: 10, p: 0.5, t: 0 },
    { x: 60, y: 40, p: 0.5, t: 40 },
    { x: 90, y: 90, p: 0.5, t: 80 },
  ],
}

function mountPad() {
  const api: React.RefObject<VectorInkPadHandle | null> = { current: null }
  const onChange = vi.fn()
  render(<VectorInkPad initialStrokes={[STROKE]} apiRef={api} onChange={onChange} />)
  return { api, onChange }
}

const undoButton = () => screen.getByLabelText(LEGACY_EN['vault.history.undo']) as HTMLButtonElement

describe('clearing the ink page is one undoable step', () => {
  beforeEach(() => {
    cleanup()
  })

  it('removes every stroke and leaves the pad its way back', () => {
    const { api, onChange } = mountPad()
    expect(api.current).not.toBeNull()

    act(() => api.current!.clear())

    expect(onChange).toHaveBeenLastCalledWith([])
    // The way back a finger has: the pad's own Undo button, enabled because clear is a history step.
    expect(undoButton().disabled).toBe(false)
  })

  it('puts the strokes back through that button, with their ids', () => {
    const { api, onChange } = mountPad()
    act(() => api.current!.clear())

    fireEvent.click(undoButton())

    const restored = onChange.mock.calls.at(-1)?.[0] as InkStroke[] | undefined
    expect(restored).toHaveLength(1)
    expect(restored?.[0]?.id).toBe(STROKE.id)
  })
})

describe('the page clears through the pad rather than around it', () => {
  // happy-dom installs its own URL class, which node:fs does not accept; resolve the path as a string.
  const source = readFileSync(resolve(process.cwd(), 'app/ink/page.tsx'), 'utf8')

  it('asks the mounted pad to clear', () => {
    expect(source).toContain('pad.current?.clear()')
    expect(source).toContain('apiRef={pad}')
  })

  it('does not remount the pad to clear it', () => {
    // Scoped to the clear itself. Restoring after a clear still remounts, because the pad reads its
    // initial strokes on mount; what must not happen is the clear throwing the history away.
    const clear = source.slice(
      source.indexOf('const clearAll = () => {'),
      source.indexOf('const undoClear'),
    )
    expect(clear).not.toContain('setPadKey')
    expect(clear).toContain('pad.current?.clear()')
  })
})
