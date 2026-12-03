/**
 * The guest session on a shared link (spec 16.46 PRO-002), as a reader meets it.
 *
 * The promise used to live only in the code: a session that lasted two hours, allowed no capture and
 * cleared on exit, with nothing on screen saying so. This test follows the three rules a person can
 * check: the banner says what the session is and how long it lasts, the session ends at two hours
 * without a reload, and leaving takes the tab's copy with it.
 */
import React from 'react'
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { GUEST_SESSION_MS, guestView, startGuest } from '@learning-hub/core/privacy/guest'
import { renderToStaticMarkup } from 'react-dom/server'
import { GuestBanner, GuestEndedNotice } from '../../src/components/public/GuestBanner'
import {
  GUEST_SESSION_KEY,
  GUEST_THEME_KEY,
  useGuestSession,
} from '../../src/components/public/use-guest-session'

const { t } = createTranslator('en')

beforeEach(() => {
  window.sessionStorage.clear()
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-03T06:00:00Z'))
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  window.sessionStorage.clear()
})

describe('the guest banner', () => {
  it('says what the session is, how long it lasts and what it will not do', () => {
    render(<GuestBanner view={guestView(startGuest(Date.now()), Date.now())} t={t} />)
    expect(screen.getByRole('status').getAttribute('data-guest-session')).toBe('active')
    expect(screen.getByText('Guest mode. Nothing is saved on this device.')).toBeTruthy()
    expect(screen.getByText(/lasts 2 hours/)).toBeTruthy()
    expect(screen.getByText(/no highlight, no note and no card is saved/)).toBeTruthy()
    expect(screen.getByText(/Closing this tab clears/)).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('asks a reader to start again once the two hours are up', () => {
    const onRestart = vi.fn()
    const view = guestView(startGuest(Date.now() - GUEST_SESSION_MS), Date.now())
    // The ended state is the notice's surface: the banner that starts a session says nothing here.
    expect(renderToStaticMarkup(<GuestBanner view={view} t={t} />)).toBe('')
    render(<GuestEndedNotice t={t} onRestart={onRestart} />)
    expect(screen.getByRole('status').getAttribute('data-guest-session')).toBe('expired')
    expect(screen.getByText('Your guest session has ended.')).toBeTruthy()
    expect(
      screen.getByText('Nothing you read here was saved: no highlight, no note and no card.'),
    ).toBeTruthy()
    // The reason comes before the action: the button is the last thing in the notice.
    const button = screen.getByRole('button', { name: 'Start a guest session again' })
    const reason = screen.getByText(/This page stays hidden until you start a guest session again/)
    expect(reason.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    fireEvent.click(button)
    expect(onRestart).toHaveBeenCalledTimes(1)
  })
})

describe('the guest session itself', () => {
  it('starts on arrival, keeps one number in this tab and nothing on the device', () => {
    const { result } = renderHook(() => useGuestSession(true))
    expect(result.current.view?.state).toBe('active')
    const started = window.sessionStorage.getItem(GUEST_SESSION_KEY)
    expect(Number(started)).toBe(Date.now())
    expect(window.localStorage.length).toBe(0)
  })

  it('does not start when the link does not allow guests', () => {
    const { result } = renderHook(() => useGuestSession(false))
    expect(result.current.view).toBeNull()
    expect(window.sessionStorage.getItem(GUEST_SESSION_KEY)).toBeNull()
  })

  it('ends at two hours and starts a fresh session on the button', () => {
    const { result } = renderHook(() => useGuestSession(true))
    act(() => {
      vi.advanceTimersByTime(GUEST_SESSION_MS + 30_000)
    })
    expect(result.current.view?.state).toBe('expired')
    act(() => result.current.restart())
    expect(result.current.view?.state).toBe('active')
  })

  it('takes the tab copy with it when the reader leaves', () => {
    const { unmount } = renderHook(() => useGuestSession(true))
    window.sessionStorage.setItem(GUEST_THEME_KEY, 'dark')
    unmount()
    expect(window.sessionStorage.getItem(GUEST_SESSION_KEY)).toBeNull()
    expect(window.sessionStorage.getItem(GUEST_THEME_KEY)).toBeNull()
  })
})
