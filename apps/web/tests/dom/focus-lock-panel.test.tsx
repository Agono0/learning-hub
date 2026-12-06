/**
 * The locked screen (spec 08 file 13, AMB-1302 to AMB-1306).
 *
 * The panel is only worth having if it does what it says: an exit that really
 * ends the session, a banner when the lock belongs to another device (and no
 * exit control there), a note that is written when the field is left, a live
 * region that follows start, pause, resume and end, and body copy that never
 * drops below the 16 px floor the layout contract prints.
 *
 * These tests drive the real component with the real core modules behind it.
 * Only the page is stood in for: `onEnd` is a spy, and the lifecycle phase is a
 * prop, exactly as `/focus` passes it.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n/index'

import { FocusLockPanel } from '../../src/components/focus/FocusLockPanel'

const { t } = createTranslator('en')

const MINE = { deviceId: 'device-mine', deviceLabel: 'This device' }
const THEIRS = { deviceId: 'device-theirs', deviceLabel: 'Kitchen laptop' }

const runningSession = {
  id: 7,
  startedAt: new Date(Date.now() - 5 * 60_000).toISOString(),
  plannedMinutes: 25,
  task: 'Read chapter 3',
}

const seed = (key: string, value: unknown) => {
  window.localStorage.setItem(key, JSON.stringify(value))
}

/** The lock record another device would have written for the same session. */
const seedOwner = (owner: { deviceId: string; deviceLabel: string }) => {
  seed('focus.lock.device', MINE)
  seed('focus.lock.owner', {
    sessionId: runningSession.id,
    deviceId: owner.deviceId,
    deviceLabel: owner.deviceLabel,
    endsAtMs: Date.now() + 20 * 60_000,
  })
}

const mount = (overrides: Partial<React.ComponentProps<typeof FocusLockPanel>> = {}) => {
  const onEnd = vi.fn()
  const utils = render(
    <FocusLockPanel
      session={runningSession}
      secondsLeft={20 * 60}
      phase="running"
      onEnd={onEnd}
      {...overrides}
    />,
  )
  return { ...utils, onEnd }
}

beforeEach(() => {
  window.localStorage.clear()
  seed('language.locale', 'en')
})

afterEach(() => {
  cleanup()
})

describe('the locked screen', () => {
  it('renders nothing to act on when nothing runs, and keeps the live region mounted', () => {
    // The panel now renders inside the page's one block, so the draft form is what
    // says no block is running; a sentence saying it again was one more thing to read.
    mount({ session: null, phase: 'draft' })
    expect(screen.queryByText(t('c4.lock.idle'))).toBeNull()
    expect(screen.queryByText(t('c4.lock.exit'))).toBeNull()
    expect(document.querySelector('[aria-live="polite"]')).toBeTruthy()
  })

  it('asks one question on Escape and ends the session with the answer that was chosen', () => {
    const { onEnd, rerender } = mount()
    act(() => {
      fireEvent.keyDown(window, { key: 'Escape' })
    })
    expect(screen.getByText(t('ambient.lock.exit-question'))).toBeTruthy()

    act(() => {
      fireEvent.click(screen.getByText(t('ambient.lock.exit-keep')))
    })
    expect(onEnd).toHaveBeenCalledTimes(1)
    expect(onEnd).toHaveBeenCalledWith(true)

    // The page clears its session when the end lands, and the panel then says
    // what the record will say: ended early, with the time that was kept.
    act(() =>
      rerender(<FocusLockPanel session={null} secondsLeft={0} phase="ended" onEnd={onEnd} />),
    )
    expect(screen.getByText(t('c4.lock.endedEarly'))).toBeTruthy()
  })

  it('ends without keeping the time when the other answer is chosen', () => {
    const { onEnd } = mount()
    act(() => {
      fireEvent.click(screen.getByText(t('c4.lock.exit')))
    })
    act(() => {
      fireEvent.click(screen.getByText(t('ambient.lock.exit-end')))
    })
    expect(onEnd).toHaveBeenCalledWith(false)
  })

  it('names the owning device and offers no exit when another device holds the lock', () => {
    seedOwner(THEIRS)
    mount()

    const banner = screen.getByText((_, element) => {
      if (element?.tagName !== 'P') return false
      const text = element.textContent ?? ''
      return (
        text.includes(t('ambient.lock.other-device').split('{')[0]) &&
        text.includes('Kitchen laptop')
      )
    })
    expect(banner).toBeTruthy()

    // The exit control is gone, the read-only line replaces it, and Escape does nothing.
    expect(screen.queryByText(t('c4.lock.exit'))).toBeNull()
    expect(screen.getByText(t('c4.lock.noExitHere'))).toBeTruthy()
    act(() => {
      fireEvent.keyDown(window, { key: 'Escape' })
    })
    expect(screen.queryByText(t('ambient.lock.exit-question'))).toBeNull()
  })

  it('keeps its own exit when this device holds the lock', () => {
    seedOwner(MINE)
    mount()
    expect(screen.getByText(t('c4.lock.exit'))).toBeTruthy()
    expect(screen.queryByText(t('c4.lock.noExitHere'))).toBeNull()
  })

  it('writes the note when the field is left and reads it back', () => {
    const first = mount()
    const field = screen.getByLabelText(t('c4.lock.note')) as HTMLTextAreaElement
    act(() => {
      fireEvent.change(field, { target: { value: 'lost the thread at page 40' } })
      fireEvent.blur(field)
    })
    expect(window.localStorage.getItem(`focus.lock.note.${runningSession.id}`)).toBe(
      'lost the thread at page 40',
    )
    first.unmount()

    mount()
    expect((screen.getByLabelText(t('c4.lock.note')) as HTMLTextAreaElement).value).toBe(
      'lost the thread at page 40',
    )
  })

  it('announces start, pause, resume and end as the phase changes', () => {
    const { rerender, onEnd } = mount()
    const live = () => document.querySelector('[aria-live]')?.textContent
    expect(live()).toBe(t('ambient.lock.announce.start'))

    const at = (phase: 'running' | 'break' | 'ended') =>
      rerender(
        <FocusLockPanel
          session={phase === 'ended' ? null : runningSession}
          secondsLeft={20 * 60}
          phase={phase}
          onEnd={onEnd}
        />,
      )

    act(() => at('break'))
    expect(live()).toBe(t('ambient.lock.announce.pause'))
    act(() => at('running'))
    expect(live()).toBe(t('ambient.lock.announce.resume'))
    act(() => at('ended'))
    expect(live()).toBe(t('ambient.lock.announce.end'))
  })

  it('shows the time the way the page clock does, not as a bare minutes count', () => {
    mount({ secondsLeft: 20 * 60 })
    expect(screen.getByText('20:00')).toBeTruthy()
  })

  it('moves focus into the question and back to the exit control', () => {
    mount()
    const exit = screen.getByText(t('c4.lock.exit')).closest('button') as HTMLButtonElement

    act(() => {
      fireEvent.keyDown(window, { key: 'Escape' })
    })
    const dialog = screen.getByRole('dialog')
    expect(dialog.contains(document.activeElement)).toBe(true)

    act(() => {
      fireEvent.keyDown(window, { key: 'Escape' })
    })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(exit)
  })

  it('shows the room chip and the room-end notice when the membership says so', () => {
    mount({ room: { inRoom: true, host: false, ended: true } })
    // One state, one label: the chip must not say "in a room" over a notice that
    // says the room ended.
    expect(screen.getByText(t('ambient.room.chip-ended'))).toBeTruthy()
    expect(screen.queryByText(t('ambient.room.chip'))).toBeNull()
    // One sentence about the ending, not two: the notice already says the session
    // keeps running, so a second line saying it again is the same fact twice.
    expect(screen.getByText(t('ambient.room.ended-while-locked'))).toBeTruthy()
  })

  it('says "in a room" only while the room is still going', () => {
    mount({ room: { inRoom: true, host: false, ended: false } })
    expect(screen.getByText(t('ambient.room.chip'))).toBeTruthy()
    expect(screen.queryByText(t('ambient.room.chip-ended'))).toBeNull()
    expect(screen.queryByText(t('ambient.room.ended-while-locked'))).toBeNull()
  })

  it('renders one control and no room control in every room state', () => {
    // The count has to hold in all three states, not only the one where a room
    // control would be hidden anyway: a control that renders only when someone is
    // in a room is exactly the sixth element this screen must not have.
    for (const room of [
      { inRoom: false, host: false, ended: false },
      { inRoom: true, host: false, ended: false },
      { inRoom: true, host: false, ended: true },
    ]) {
      const { container, unmount } = mount({ room })
      expect(container.querySelectorAll('button')).toHaveLength(1)
      expect(screen.queryByText(t('c4.lock.joinRoom'))).toBeNull()
      expect(screen.queryByText(t('c4.lock.leaveRoom'))).toBeNull()
      expect(screen.queryByText(t('c4.lock.endRoom'))).toBeNull()
      unmount()
    }

    // With the question open the screen holds its two answers and nothing else.
    const { container } = mount()
    act(() => {
      fireEvent.keyDown(window, { key: 'Escape' })
    })
    expect(container.querySelectorAll('button')).toHaveLength(3)
  })

  it('keeps every piece of body copy at or above the 16 px floor it prints', () => {
    const { container } = mount()
    const under = Array.from(container.querySelectorAll<HTMLElement>('*')).filter((element) =>
      Array.from(element.classList).some((token) => {
        const size = /^text-(xs|sm|base|lg|xl|[2-9]xl|\[\d+(?:\.\d+)?(?:px|rem)\])$/.exec(token)
        if (size === null) return false
        if (size[1] === 'base' || /^[2-9]xl$|^lg$|^xl$/.test(size[1])) return false
        if (size[1].startsWith('[')) {
          const px = /^\[(\d+(?:\.\d+)?)px\]$/.exec(size[1])
          if (px !== null) return Number(px[1]) < 16
          const rem = /^\[(\d+(?:\.\d+)?)rem\]$/.exec(size[1])
          return rem !== null && Number(rem[1]) < 1
        }
        return true
      }),
    )
    expect(under.map((element) => element.className)).toEqual([])

    // The buttons carry their own size class, because `.btn` alone is 14 px.
    for (const button of Array.from(container.querySelectorAll('button'))) {
      expect(button.className).toContain('text-base')
    }
  })
})
