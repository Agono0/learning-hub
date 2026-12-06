/**
 * A crash callout in the reader's language.
 *
 * The boundary printed the taxonomy's English title and recovery sentence, plus English "Try again"
 * and "Reload the page". All of it now comes from the `s4.el.failure.*` family. Two controls: the
 * Arabic screen must show Arabic, and the English screen must still show core's own sentence.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, waitFor } from '@testing-library/react'
import { CATALOGS } from '@learning-hub/core/i18n/index'

const state = vi.hoisted(() => ({ locale: 'ar' }))

vi.mock('@/lib/settings-store', () => ({
  useStoredSetting: (id: string) => (id === 'language.locale' ? state.locale : 'latn'),
  writeStoredSetting: () => undefined,
  SETTINGS_CHANGED_EVENT: 'settings-changed',
  subscribe: () => () => undefined,
}))

import { ErrorBoundary } from '../../src/ui/ErrorBoundary'

const plain = (text: string): string => text.replace(/[\u2066-\u2069\u200e\u200f\u061c]/g, '')

function Crashes(): never {
  throw new Error('boom')
}

beforeEach(() => {
  cleanup()
  state.locale = 'ar'
})
afterEach(() => cleanup())

const body = () => plain(document.body.textContent ?? '')

describe('a crash callout', () => {
  it('is Arabic on an Arabic screen', async () => {
    render(
      <ErrorBoundary label="قسم الاختبار">
        <Crashes />
      </ErrorBoundary>,
    )
    await waitFor(() => expect(body()).toContain(CATALOGS.ar['s4.el.failure.title.unknown']))
    expect(body()).toContain(CATALOGS.ar['s4.el.failure.recovery.unknown'])
    expect(body()).toContain(CATALOGS.ar['s4.el.failure.retry'])
    expect(body()).not.toContain(CATALOGS.en['s4.el.failure.title.unknown'])
    expect(body()).not.toContain(CATALOGS.en['s4.el.failure.retry'])
  })

  it("is still core's own sentence on an English screen", async () => {
    state.locale = 'en'
    render(
      <ErrorBoundary label="Panel">
        <Crashes />
      </ErrorBoundary>,
    )
    await waitFor(() => expect(body()).toContain(CATALOGS.en['s4.el.failure.title.unknown']))
    expect(body()).toContain(CATALOGS.en['s4.el.failure.recovery.unknown'])
  })
})
