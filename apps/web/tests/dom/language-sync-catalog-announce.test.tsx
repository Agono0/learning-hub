/**
 * The interface language is not pushed to the server just because a page rendered.
 *
 * `announceCatalogsChanged` (use-app-translator.ts) fires `lh-settings-changed` with the id
 * `language.locale` to force every translator consumer to re-render when the Arabic chunk lands.
 * `settings-sync` listens on that same event and reads any event for an account-scope setting as
 * "this device just changed it", so every page load queued a write of whatever language the page
 * had at that moment.
 *
 * The cost is not theoretical: in the first ui-shots run that rendered screens, an English page
 * pushed `language.locale = "en"` to the server, and every Arabic page after it pulled that write
 * over its own stored "ar" - the app flipped back to English seconds after boot. The Playwright
 * trace of the Arabic /focus frame shows the sync answer carrying
 * `{"key":"language.locale","value":"\"en\""}` and `<html lang="en" dir="ltr">` on a page whose
 * spec had stored "ar".
 *
 * This is the guard: a catalog announcement queues nothing, a real write still syncs.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup } from '@testing-library/react'

const apiGet = vi.fn(async (_path: string, _query?: unknown) => ({ now: 1, writes: [] }))
const apiSend = vi.fn(async (_path: string, _method: string, _body?: unknown) => ({
  now: 2,
  accepted: ['language.locale'],
  refused: [],
  conflicts: [],
  writes: [],
}))

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...args: unknown[]) => apiGet(...(args as [string, unknown])),
    apiSend: (...args: unknown[]) => apiSend(...(args as [string, string, unknown])),
  }
})

import { startSettingsSync } from '../../src/lib/settings-sync'
import { announceCatalogsChanged } from '../../src/lib/use-app-translator'
import { writeStoredSetting } from '../../src/lib/settings-store'

let stop: (() => void) | null = null

beforeEach(() => {
  cleanup()
  vi.useFakeTimers()
  apiGet.mockClear()
  apiSend.mockClear()
  window.localStorage.clear()
  window.localStorage.setItem('language.locale', JSON.stringify('en'))
})

afterEach(() => {
  stop?.()
  stop = null
  vi.useRealTimers()
  window.localStorage.clear()
})

/** The writes this device sent to the server, flattened out of every POST. */
function pushedKeys(): string[] {
  return apiSend.mock.calls.flatMap((call) => {
    const body = call[2] as { writes?: { key: string }[] } | undefined
    return (body?.writes ?? []).map((w) => w.key)
  })
}

describe('settings sync and the catalog announcement', () => {
  it('queues nothing when a catalog lands', async () => {
    stop = startSettingsSync()
    await vi.advanceTimersByTimeAsync(1000)
    expect(pushedKeys()).toEqual([])

    announceCatalogsChanged()
    await vi.advanceTimersByTimeAsync(1000)

    expect(pushedKeys()).toEqual([])
  })

  it('still sends a language the person actually chose', async () => {
    stop = startSettingsSync()
    await vi.advanceTimersByTimeAsync(1000)

    expect(writeStoredSetting('language.locale', 'ar')).toBe(true)
    await vi.advanceTimersByTimeAsync(1000)

    expect(pushedKeys()).toEqual(['language.locale'])
  })
})
