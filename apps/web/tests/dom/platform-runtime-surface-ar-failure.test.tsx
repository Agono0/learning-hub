/**
 * A failure on an Arabic page is Arabic, and the panel's own copy with it.
 *
 * The panel already said its battery-reading failure in the reader's language, but the report
 * failure fell through to the English `LoadFailure` with a raw `failure.what.this` slug, so an Arabic
 * page showed an English sentence under an Arabic heading. That is the shape this sweep exists to
 * remove: a translated key over an untranslated failure looks right until the request fails.
 *
 * So this file does not assert a key swap. It fails the request and asserts the sentence the reader
 * actually gets: the catalog's own load-failure line, with the Arabic name of the thing that did not
 * load, and no raw key anywhere on the page.
 *
 * Run locally on 2026-12-08 against main's catalogs, with the rest of the Arabic DOM suite; the PR
 * body names the pass count.
 */
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { apiGet } from '@/lib/transport'

import { PlatformRuntimeSurfacePanel } from '../../src/components/PlatformRuntimeSurfacePanel'
import { ar as c6Ar } from '@learning-hub/core/i18n/catalogs/lanes/c6-platform-server.ar'
import { en as c6En } from '@learning-hub/core/i18n/catalogs/lanes/c6-platform-server'
import { ar as s4Ar } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers.ar'

/** The translator isolates a substituted value in an RTL sentence: U+2068 ... U+2069. */
const isolate = (text: string) => '\u2068' + text + '\u2069'

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(),
  apiSend: vi.fn(async () => {
    throw new Error('boom')
  }),
}))

const envelope = {
  ok: true,
  connection: 'online',
  sections: [],
  input: {
    locale: 'ar',
    batteryLevel: 62,
    batteryCharging: false,
    thermal: 'nominal',
    platformOnline: true,
    probeReachable: true,
    apiReachable: true,
  },
}

beforeEach(() => {
  window.localStorage.clear()
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
  vi.mocked(apiGet).mockRejectedValue(new Error('boom'))
})

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

it('says the report failure in Arabic, naming the thing in Arabic', async () => {
  render(<PlatformRuntimeSurfacePanel />)

  const failures = await screen.findAllByTestId('localized-load-failure')
  expect(failures.length).toBeGreaterThan(0)

  const said = failures.map((node) => node.textContent ?? '').join(' ')
  // The catalog's line, with this panel's own Arabic name for what failed.
  const expected = s4Ar['s4.el.failure.loadTitle'].replace('{what}', isolate(c6Ar['c6.platform.runtime.reportWhat']))
  expect(said).toContain(expected)
  expect(said).not.toContain(c6En['c6.platform.runtime.reportWhat'])
  expect(said).not.toContain('failure.what.this')
})

it('leaves no raw key or English heading on the page', async () => {
  render(<PlatformRuntimeSurfacePanel />)
  await screen.findAllByTestId('localized-load-failure')

  const text = document.body.textContent ?? ''
  expect(text).not.toContain('s4.el.failure')
  expect(text).not.toContain('c6.platform.runtime')
  expect(text).not.toContain('failure.what')
  // The heading, the paragraph under it and the button: the three the eye reads on this panel.
  for (const key of [
    'c6.platform.runtime.title',
    'c6.platform.runtime.subtitle',
    'c6.platform.runtime.refresh',
  ] as const) {
    expect(text).toContain(c6Ar[key])
    expect(text).not.toContain(c6En[key])
  }
  // #7156's key owns the refresh label now: the Arabic one is what a reader hears, the English not.
  expect(screen.getByLabelText(c6Ar['c6.platform.runtime.refreshReport'])).toBeTruthy()
  expect(screen.queryByLabelText(c6En['c6.platform.runtime.refreshReport'])).toBeNull()
})

it('words the connection badge in Arabic when the report loads', async () => {
  vi.mocked(apiGet).mockResolvedValue(envelope)

  render(<PlatformRuntimeSurfacePanel />)

  // The badge printed the server's enum raw, which read "online" on an Arabic screen.
  expect(await screen.findByText(c6Ar['c6.platform.runtime.connection.online'])).toBeTruthy()
  const text = document.body.textContent ?? ''
  expect(text).not.toContain(c6En['c6.platform.runtime.connection.online'])
  expect(text).toContain(c6Ar['c6.platform.runtime.battery'])
})

it("words the report's known values in Arabic and passes an unknown one through", async () => {
  vi.mocked(apiGet).mockResolvedValue({
    ...envelope,
    input: { ...envelope.input, thermal: 'serious', locale: 'ar' },
  })

  render(<PlatformRuntimeSurfacePanel />)
  await screen.findByText(c6Ar['c6.platform.runtime.connection.online'])

  const text = document.body.textContent ?? ''
  expect(text).toContain(c6Ar['c6.platform.runtime.thermalState.serious'])
  expect(text).not.toContain(c6En['c6.platform.runtime.thermalState.serious'])
  expect(text).toContain(c6Ar['c6.platform.runtime.localeName.ar'])
  expect(text).not.toContain(c6En['c6.platform.runtime.localeName.ar'])

  // A state the map has never met prints itself, which is what the panel did before the map existed.
  cleanup()
  vi.mocked(apiGet).mockResolvedValue({
    ...envelope,
    input: { ...envelope.input, thermal: 'toasty' },
  })
  render(<PlatformRuntimeSurfacePanel />)
  expect(await screen.findByText(/toasty/)).toBeTruthy()
})
