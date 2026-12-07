/**
 * The noun in a failure notice is Arabic in an Arabic session.
 *
 * `LocalizedLoadFailure` takes the noun already translated, so a noun written in the source is
 * painted into the Arabic sentence unchanged: the four reads in `NearbyPanel` said "the sync health
 * for this device" under «تعذّر تحميل …», and `PlatformRuntimeSurfacePanel` said the literal
 * `failure.what.batteryReading`. The component cannot catch either, because it cannot tell a noun
 * from a key - so the assertion belongs where the reader meets it, on the rendered sentence.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { expectArabicFailure } from '../support/arabic-failure'
import { ar as failureWhatAr } from '@learning-hub/core/i18n/catalogs/lanes/failure-what.ar'

const apiGet = vi.fn()
vi.mock('@/lib/transport', () => ({
  apiGet: (...args: unknown[]) => apiGet(...args),
  apiSend: vi.fn(),
  HubApiError: class HubApiError extends Error {},
}))

/** The frame and the nouns, in Arabic, resolved the way the app resolves them. */
vi.mock('@/lib/use-app-translator', async () => {
  const frame = await import('@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers.ar')
  const nouns = await import('@learning-hub/core/i18n/catalogs/lanes/failure-what.ar')
  const retry = await import('@learning-hub/core/i18n/catalogs/lanes/s4-s50.ar')
  const catalog = {
    ...(frame.ar as Record<string, string>),
    ...(nouns.ar as Record<string, string>),
    ...(retry.ar as Record<string, string>),
  }
  const fill = (text: string, params?: Record<string, string | number>) =>
    text.replace(/\{(\w+)\}/g, (_, key: string) => String(params?.[key] ?? `{${key}}`))
  const t = (key: string, params?: Record<string, string | number>) => {
    const value = catalog[key]
    return value === undefined ? key : fill(value, params)
  }
  return { useAppTranslator: () => ({ dir: 'rtl', t }) }
})

import { useAppTranslator } from '@/lib/use-app-translator'
import { SyncHealthSection } from '../../src/components/NearbyPanel'

afterEach(() => {
  cleanup()
  apiGet.mockReset()
})

type Translate = Parameters<typeof SyncHealthSection>[0]['t']

describe('the noun in an Arabic failure notice', () => {
  it('names the sync health in Arabic rather than in the source language', async () => {
    apiGet.mockRejectedValue(new Error('offline'))
    const { t } = useAppTranslator()
    render(<SyncHealthSection t={t as unknown as Translate} />)

    const failure = await screen.findByTestId('localized-load-failure')
    expect(failure.textContent).toContain(failureWhatAr['failure.what.syncHealth'])
    expect(failure.textContent).not.toMatch(/sync health/)
    expectArabicFailure(failure, 'the sync health failure')
  })
})
