// @vitest-environment happy-dom
/**
 * The Planner's one clock (planner one-clock dial).
 *
 * The component's claim is that the ring *is* the day: the value is minutes since midnight, the
 * press picks the block under the pointer, and the drag moves the day by that same number. Three
 * things in it can be wrong in ways a screenshot never shows, so they are the three tested here:
 *
 * - the snap, which is the one place a minute becomes a tick, including at both ends of the day;
 * - the block lookup, which must answer the block that *contains* the minute and not the one that
 *   merely starts at it - a half-open interval, so 10:00 belongs to the block that starts there and
 *   not to the one that ends there;
 * - the press, which is a selection and not a move: only a press on the block already selected
 *   starts a drag, and only then does a released time come back.
 *
 * Stillness is pinned on, so the settle lands on the tick without a spring running in the test; the
 * value that comes back is the same either way, which is the component's own rule for reduced
 * motion.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

vi.mock('@/motion', () => ({ useStillness: () => true }))

import {
  OneClockDial,
  snapToTick,
  type DayBlock,
  type OneClockDialProps,
} from '../src/components/planner/OneClockDial'

afterEach(cleanup)

const DAY = 24 * 60
const SIZE = 320
const CENTRE = SIZE / 2

/** A pointer position on the ring for a minute: 0 at the top, running clockwise like a clock. */
function pointAt(min: number): { clientX: number; clientY: number } {
  const theta = ((min / DAY) * 360 - 90) * (Math.PI / 180)
  return { clientX: CENTRE + Math.cos(theta) * 140, clientY: CENTRE + Math.sin(theta) * 140 }
}

/**
 * Mount the dial over a box that happy-dom would otherwise report as zero-sized, and stub the
 * pointer capture the component uses to keep a drag that leaves the ring.
 */
function mountDial(props: Partial<OneClockDialProps> = {}) {
  const onChangeMin = vi.fn()
  const onCommitMin = vi.fn()
  const onSelectBlock = vi.fn()
  const utils = render(
    <OneClockDial
      blocks={[]}
      valueMin={0}
      onChangeMin={onChangeMin}
      onCommitMin={onCommitMin}
      onSelectBlock={onSelectBlock}
      size={SIZE}
      {...props}
    />,
  )
  const dial = screen.getByRole('slider')
  vi.spyOn(dial, 'getBoundingClientRect').mockReturnValue({
    left: 0,
    top: 0,
    right: SIZE,
    bottom: SIZE,
    width: SIZE,
    height: SIZE,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  } as DOMRect)
  Object.assign(dial, {
    setPointerCapture: vi.fn(),
    releasePointerCapture: vi.fn(),
    hasPointerCapture: vi.fn(() => true),
  })
  return { ...utils, dial, onChangeMin, onCommitMin, onSelectBlock }
}

const at = (min: number) => pointAt(min)

describe('snapToTick: the one place a minute becomes a tick', () => {
  it('rounds to the nearest tick, not down', () => {
    expect(snapToTick(7, 15)).toBe(0)
    expect(snapToTick(8, 15)).toBe(15)
    expect(snapToTick(22, 15)).toBe(15)
    expect(snapToTick(23, 15)).toBe(30)
  })

  it('holds the start of the day at 0, even from a negative minute', () => {
    expect(snapToTick(-1, 15)).toBe(0)
    expect(snapToTick(-30, 15)).toBe(0)
    expect(snapToTick(0, 15)).toBe(0)
  })

  it('holds the end of the day one tick short of midnight, never at it', () => {
    // 23:59 rounds up to midnight, which is the next day: the last tick is the answer.
    expect(snapToTick(DAY - 1, 15)).toBe(DAY - 15)
    expect(snapToTick(DAY, 15)).toBe(DAY - 15)
    expect(snapToTick(DAY + 90, 15)).toBe(DAY - 15)
    expect(snapToTick(DAY, 60)).toBe(DAY - 60)
  })
})

describe('the block lookup answers the block that contains the minute', () => {
  const blocks: DayBlock[] = [
    { id: 'deep', title: 'Deep work', startMin: 540, endMin: 600 },
    { id: 'standup', title: 'Standup', startMin: 600, endMin: 660 },
  ]

  it('selects a block from a minute inside it, not only from its start', () => {
    const { dial, onSelectBlock } = mountDial({ blocks })
    fireEvent.pointerDown(dial, { pointerId: 1, ...at(570) })
    expect(onSelectBlock).toHaveBeenCalledWith('deep')
  })

  it('gives the minute a block ends on to the block that starts there', () => {
    const { dial, onSelectBlock } = mountDial({ blocks })
    fireEvent.pointerDown(dial, { pointerId: 1, ...at(600) })
    expect(onSelectBlock).toHaveBeenLastCalledWith('standup')
    fireEvent.pointerDown(dial, { pointerId: 1, ...at(599) })
    expect(onSelectBlock).toHaveBeenLastCalledWith('deep')
  })

  it('clears the selection when the press lands on no block at all', () => {
    const { dial, onSelectBlock } = mountDial({ blocks })
    fireEvent.pointerDown(dial, { pointerId: 1, ...at(120) })
    expect(onSelectBlock).toHaveBeenLastCalledWith(null)
  })
})

describe('a press is a selection, a press on the selection is a drag', () => {
  const blocks: DayBlock[] = [{ id: 'deep', title: 'Deep work', startMin: 540, endMin: 600 }]

  it('does not move the day when the press selects another block', () => {
    const { dial, onChangeMin, onSelectBlock } = mountDial({
      blocks,
      selectedId: null,
      valueMin: 120,
    })
    fireEvent.pointerDown(dial, { pointerId: 1, ...at(570) })
    expect(onSelectBlock).toHaveBeenCalledWith('deep')
    expect(onChangeMin).not.toHaveBeenCalled()
  })

  it('reports the time it was released on, snapped to the tick', () => {
    const { dial, onChangeMin, onCommitMin } = mountDial({
      blocks,
      selectedId: 'deep',
      valueMin: 540,
    })
    fireEvent.pointerDown(dial, { pointerId: 1, ...at(570) })
    fireEvent.pointerMove(dial, { pointerId: 1, ...at(586) })
    fireEvent.pointerUp(dial, { pointerId: 1, ...at(586) })
    expect(onCommitMin).toHaveBeenCalledTimes(1)
    expect(onCommitMin).toHaveBeenCalledWith(585)
    expect(onChangeMin).toHaveBeenLastCalledWith(585)
  })

  it('ignores a move and a release from a pointer that never pressed', () => {
    const { dial, onChangeMin, onCommitMin } = mountDial({
      blocks,
      selectedId: 'deep',
      valueMin: 540,
    })
    fireEvent.pointerMove(dial, { pointerId: 9, ...at(900) })
    fireEvent.pointerUp(dial, { pointerId: 9, ...at(900) })
    expect(onChangeMin).not.toHaveBeenCalled()
    expect(onCommitMin).not.toHaveBeenCalled()
  })
})

describe('the dial mounts as a control and reports its own change', () => {
  const blocks: DayBlock[] = [{ id: 'deep', title: 'Deep work', startMin: 540, endMin: 600 }]

  it('renders the day it is showing, with the block under the value', () => {
    mountDial({ blocks, valueMin: 570, label: 'Your day' })
    const dial = screen.getByRole('slider', { name: 'Your day' })
    expect(dial.getAttribute('aria-valuemin')).toBe('0')
    expect(dial.getAttribute('aria-valuemax')).toBe(String(DAY - 15))
    expect(dial.getAttribute('aria-valuenow')).toBe('570')
    expect(dial.getAttribute('aria-valuetext')).toBe('09:30, Deep work')
  })

  it('moves a tick per arrow and reports the tick it moved to', () => {
    const { dial, onChangeMin, onCommitMin } = mountDial({
      blocks,
      selectedId: 'deep',
      valueMin: 540,
    })
    fireEvent.keyDown(dial, { key: 'ArrowRight' })
    expect(onChangeMin).toHaveBeenLastCalledWith(555)
    expect(onCommitMin).toHaveBeenLastCalledWith(555)
    fireEvent.keyDown(dial, { key: 'ArrowLeft' })
    expect(onCommitMin).toHaveBeenLastCalledWith(525)
  })

  it('lands Home and End on the first and last tick, not past them', () => {
    const { dial, onCommitMin } = mountDial({ blocks, selectedId: 'deep', valueMin: 540 })
    fireEvent.keyDown(dial, { key: 'End' })
    expect(onCommitMin).toHaveBeenLastCalledWith(DAY - 15)
    fireEvent.keyDown(dial, { key: 'Home' })
    expect(onCommitMin).toHaveBeenLastCalledWith(0)
  })

  it('does nothing on an arrow when no block is selected', () => {
    const { dial, onChangeMin, onCommitMin } = mountDial({
      blocks,
      selectedId: null,
      valueMin: 540,
    })
    expect(dial.getAttribute('aria-disabled')).toBe('true')
    fireEvent.keyDown(dial, { key: 'ArrowRight' })
    expect(onChangeMin).not.toHaveBeenCalled()
    expect(onCommitMin).not.toHaveBeenCalled()
  })
})
