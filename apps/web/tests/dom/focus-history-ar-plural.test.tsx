/**
 * The session list's minutes line in Arabic, where `focus.history.minutes` is an ICU plural.
 *
 * Not a crash today: the component hands the selector a number. This is the guard for the day the
 * call site starts passing a pre-formatted string, or the message grows a block the English render
 * never enters.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { createAppTranslator } from '../../src/lib/app-translator'
import { SessionHistory } from '../../src/components/focus/SessionHistory'

// The surface builds its translator through `createAppTranslator`, which resolves the numerals
// preference and passes it to `createTranslator`. The bare factory leaves that option out, and a
// plural block then writes `#` with `String()`, which is Latin digits inside an Arabic sentence -
// the disagreement this case is about, produced by the expectation rather than by the row
// (`apps/web/src/lib/app-translator.ts:68-74`, `packages/core/src/i18n/index.ts:173-176`).
const ar = createAppTranslator('ar', undefined).t

/** The product writes bidi isolates around numbers; the words are what this test is about. */
const strip = (text: string) => text.replace(/[\u2066-\u2069\u200e\u200f]/g, '')

const row = {
  id: 's1',
  startedAt: '2026-12-04T09:00:00.000Z',
  endedAt: '2026-12-04T09:25:00.000Z',
  localDate: '2026-12-04',
  plannedMinutes: 25,
  focusedSeconds: 25 * 60,
  breaks: 0,
  breakSeconds: 0,
}

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () =>
        new Response(JSON.stringify({ sessions: [row] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
    ),
  )
})
afterEach(() => vi.unstubAllGlobals())

describe('the session list in Arabic', () => {
  it('writes the minutes line through the plural block', async () => {
    render(<SessionHistory locale="ar" />)
    const text = strip((await screen.findByText(/2026-12-04/)).textContent ?? '')
    expect(text).toContain(strip(ar('focus.history.minutes', { n: 25 })))
  })
})
