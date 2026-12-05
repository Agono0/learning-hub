/**
 * The pre-session countdown's announcement in Arabic: the seconds reach the plural block as a
 * number.
 *
 * The overlay used to announce `String(remainingSeconds)`. English reads `focus.countdown.aria` as
 * a plain `{n}`, so nothing showed; the Arabic value is a plural block, and plural.ts refuses a
 * string, so the announcement threw instead of speaking (#3524, same class as the automations
 * notice).
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { stripBidi } from '../helpers/bidi'

const said: string[] = []

vi.mock('@/ui/LiveAnnouncer', () => ({
  useAnnounce: () => (text: string) => {
    said.push(text)
  },
}))

const { CountdownOverlay } = await import('../../src/components/focus/CountdownOverlay')

beforeEach(() => {
  cleanup()
  said.length = 0
})
afterEach(() => vi.clearAllMocks())

describe('the Arabic countdown announcement', () => {
  it('speaks the few form for 3 seconds', () => {
    render(<CountdownOverlay remainingSeconds={3} onSkip={() => {}} locale="ar" />)
    expect(said.map(stripBidi)).toContain('يبدأ بعد 3 ثوانٍ')
  })

  it('speaks the dual for 2 seconds', () => {
    render(<CountdownOverlay remainingSeconds={2} onSkip={() => {}} locale="ar" />)
    expect(said.map(stripBidi)).toContain('يبدأ بعد ثانيتين')
  })
})
