/**
 * The capabilities bench speaks the reader's language.
 *
 * The panel carried its heading, the device sentence, the re-read button, the read-only badge, the
 * bench note, seventeen bench and field labels and four aria names as English literals. The section
 * statements themselves come from the capabilities endpoint and are not this file's copy.
 *
 * Not run tonight: local runs are stopped by the owner's order. Written to be run later; the PR body
 * says it was not run.
 */
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { PlatformCapabilitiesPanel } from '../../src/components/PlatformCapabilitiesPanel'
import { ar as platformAr } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform.ar'
import { en as platformEn } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform'
import { ar as cplatfAr } from '@learning-hub/core/i18n/catalogs/lanes/c6-platform-server.ar'
import { en as cplatfEn } from '@learning-hub/core/i18n/catalogs/lanes/c6-platform-server'

const envelope = {
  ok: true,
  report: {
    sections: [
      { id: 'lock', title: 'Lock', summary: 's', items: [] },
      { id: 'security', title: 'Security', summary: 's', items: [] },
      { id: 'locale', title: 'Locale', summary: 's', items: [] },
      { id: 'print', title: 'Print', summary: 's', items: [] },
      { id: 'notifications', title: 'Notifications', summary: 's', items: [] },
      { id: 'input', title: 'Input', summary: 's', items: [] },
    ],
  },
  input: { formFactor: 'phone', os: 'iOS', dueCount: 4, permission: 'granted' },
}

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(async () => envelope),
  apiSend: vi.fn(async () => ({})),
}))

beforeEach(() => {
  window.localStorage.clear()
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
})

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

it('renders the heading, the device sentence and the read-only note in Arabic', async () => {
  render(<PlatformCapabilitiesPanel />)

  expect(await screen.findByText(platformAr['platform.caps.title'])).toBeTruthy()
  const text = document.body.textContent ?? ''
  expect(text).toContain(platformAr['platform.caps.preamble'])
  expect(text).toContain(platformAr['platform.caps.cardsDue'])
  expect(text).toContain(platformAr['platform.caps.readOnly'])
  expect(text).toContain(platformAr['platform.caps.benchNote'])
  expect(text).not.toContain(platformEn['platform.caps.title'])
  expect(text).not.toContain(platformEn['platform.caps.benchNote'])
})

it('names every bench and field in Arabic', async () => {
  render(<PlatformCapabilitiesPanel />)
  await screen.findByText(platformAr['platform.caps.title'])

  for (const key of [
    'platform.caps.bench.lock',
    'platform.caps.field.idleMinutes',
    'platform.caps.field.idleFor',
    'platform.caps.field.failedUnlocks',
    'platform.caps.bench.secret',
    'platform.caps.bench.navigation',
    'platform.caps.bench.time',
    'platform.caps.bench.date',
    'platform.caps.bench.print',
    'platform.caps.bench.notification',
    'platform.caps.bench.badge',
    'platform.caps.bench.paste',
  ] as const) {
    expect(screen.getAllByText(platformAr[key]).length).toBeGreaterThan(0)
    expect(screen.queryByText(platformEn[key])).toBeNull()
  }

  for (const key of [
    'c6.platform.capabilities.text.aria',
    'c6.platform.links.link.aria',
    'c6.platform.capabilities.typedTime.aria',
    'c6.platform.capabilities.markup.aria',
  ] as const) {
    expect(screen.getByLabelText(platformAr[key])).toBeTruthy()
    expect(screen.queryByLabelText(platformEn[key])).toBeNull()
  }
})
