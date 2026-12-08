/**
 * The tab that was resumed says the session moved (AMB-2902 rule 5, F22).
 *
 * A move is not a copy: the device that held the session stops, and the next time its owner looks
 * at it, it says only that the session moved - once. The flag is what a transport would write when
 * a move completes; this test seeds it the way that transport would, because the transport itself
 * is not in the tree (F22's prerequisite) and the display half has to be pinned independently of it.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'

vi.mock('@/lib/use-app-translator', async () => {
  const lane = await import('@learning-hub/core/i18n/catalogs/lanes/foc-phone')
  return {
    useAppTranslator: () => ({
      t: (key: string) => (lane.en as Record<string, string>)[key] ?? key,
      dir: 'ltr',
    }),
  }
})

import { MovedSessionNotice } from '../../src/components/focus/MovedSessionNotice'
import { MOVE_NOTICE_KEY } from '@learning-hub/core/focus/resume/device-move'
import { en as focPhoneEn } from '@learning-hub/core/i18n/catalogs/lanes/foc-phone'

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(cleanup)

describe('the resumed tab says it moved', () => {
  it('says it in the catalog words the rule carries', () => {
    window.localStorage.setItem(MOVE_NOTICE_KEY, '1')
    render(<MovedSessionNotice locale="en" />)
    expect(screen.getByTestId('focus-moved').textContent).toBe(
      focPhoneEn['focPhone.moved.line'],
    )
  })

  it('says it once: reading it clears the flag, so a second visit is silent', () => {
    window.localStorage.setItem(MOVE_NOTICE_KEY, '1')
    const first = render(<MovedSessionNotice locale="en" />)
    expect(screen.getByTestId('focus-moved')).toBeTruthy()
    expect(window.localStorage.getItem(MOVE_NOTICE_KEY)).toBeNull()
    first.unmount()
    render(<MovedSessionNotice locale="en" />)
    expect(screen.queryByTestId('focus-moved')).toBeNull()
  })

  it('says nothing on a device whose session did not move', () => {
    render(<MovedSessionNotice locale="en" />)
    expect(screen.queryByTestId('focus-moved')).toBeNull()
  })
})
