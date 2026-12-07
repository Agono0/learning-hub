/**
 * Clear all on /ink is one press, and taking it back is one more. The page keeps what the press
 * removed and offers Undo beside the notice; the pad is remounted so its canvas is empty.
 *
 * These cases drive the page the way a person does: press Clear all, read what the page shows,
 * press Undo. They replace two assertions that grepped `app/ink/page.tsx` for `pad.current?.clear()`
 * and for the absence of `setPadKey`. Those assertions failed on main when 8bb7a176 (#5330) gave the
 * page its own undo - a landing that improved the page - and told nobody whether clearing still
 * worked, because grepping a page file is a test that nobody edited a line, not a test of the ink
 * region. The labels come from the lane catalog, never typed here.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { LEGACY_EN } from '@learning-hub/core/i18n/catalogs/legacy-en'
import { en as inkEn } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture'
import { encodeStroke, type InkStroke } from '@learning-hub/core/ink/index'
import { VectorInkPad, type VectorInkPadHandle } from '../../src/ui/VectorInkPad'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: stub.get, apiSend: stub.send }
})

import InkPage from '../../app/ink/page'

const STROKES_URL = '/api/ink/page/ink-main/strokes'
const PAGE = inkEn['l6.ink.page'] ?? 'l6.ink.page'
const EMPTY = inkEn['l6.ink.emptyPage'] ?? 'l6.ink.emptyPage'
const CLEAR = inkEn['l6.ink.clear'] ?? 'l6.ink.clear'
const CLEARED = inkEn['l6.ink.cleared'] ?? 'l6.ink.cleared'
const UNDO_CLEAR = inkEn['l6.ink.undoClear'] ?? 'l6.ink.undoClear'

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

/** The reads the page and its panels make, with the one stroke the pad should be drawing. */
function answerReads() {
  stub.get.mockImplementation((url: string) => {
    const u = String(url)
    if (u.includes('/regions')) return Promise.resolve({ regions: [] })
    if (u.includes('/presets')) return Promise.resolve({ presets: [], stored: false })
    if (u.includes('/strokes')) {
      return Promise.resolve({ strokes: [{ id: STROKE.id, payload: encodeStroke(STROKE) }] })
    }
    return Promise.resolve({})
  })
}

/** The canvas names itself with the number of strokes it is drawing. */
const canvasWithOneStroke = () => screen.findByRole('img', { name: `${PAGE}: 1` })
const emptyCanvas = () => screen.findByRole('img', { name: EMPTY })

beforeEach(() => {
  stub.get.mockReset()
  stub.send.mockReset()
  stub.send.mockResolvedValue({ ok: true })
  answerReads()
})

afterEach(() => cleanup())

describe('the pad itself clears as one history step', () => {
  const undoButton = () => screen.getByLabelText(LEGACY_EN['vault.history.undo']) as HTMLButtonElement

  function mountPad() {
    const api: React.RefObject<VectorInkPadHandle | null> = { current: null }
    const onChange = vi.fn()
    render(<VectorInkPad initialStrokes={[STROKE]} apiRef={api} onChange={onChange} />)
    return { api, onChange }
  }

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

describe('clearing the ink page is one press and one undo', () => {
  it('draws the stroke it read before anything is pressed', async () => {
    render(<InkPage />)
    expect(await canvasWithOneStroke()).toBeTruthy()
  })

  it('empties the canvas and says the page was cleared', async () => {
    render(<InkPage />)
    await canvasWithOneStroke()

    fireEvent.click(screen.getByRole('button', { name: new RegExp(CLEAR) }))

    expect(await emptyCanvas()).toBeTruthy()
    expect(screen.getByText(CLEARED)).toBeTruthy()
  })

  it('sends the removal to the server rather than only emptying the screen', async () => {
    render(<InkPage />)
    await canvasWithOneStroke()

    fireEvent.click(screen.getByRole('button', { name: new RegExp(CLEAR) }))

    await screen.findByText(CLEARED)
    const calls = stub.send.mock.calls.map((c) => String(c[0]))
    expect(calls).toContain(STROKES_URL)
  })

  it('puts the stroke back and takes the notice away when Undo is pressed', async () => {
    render(<InkPage />)
    await canvasWithOneStroke()
    fireEvent.click(screen.getByRole('button', { name: new RegExp(CLEAR) }))
    await emptyCanvas()

    // The pad's own Undo button carries the same label as the page's Undo, so this takes the one
    // inside the notice rather than whichever comes first in the document.
    const notice = screen.getByText(CLEARED).closest('[role="status"]') as HTMLElement
    fireEvent.click(within(notice).getByRole('button', { name: UNDO_CLEAR }))

    expect(await canvasWithOneStroke()).toBeTruthy()
    expect(screen.queryByText(CLEARED)).toBeNull()
  })
})
