/**
 * The outbox block speaks the reader's language.
 *
 * The block carried its heading, the counts line, the reading line, the send button's name and both
 * of its labels, the empty-state sentence, the refused reason and the stale badge. It also printed
 * the queued row's state straight from the view, so the reader saw `pending` and `failed`.
 *
 * The server still writes the drain summary it sends; this file only owns the copy it renders itself.
 */
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { PlatformOutboxSection } from '../../src/components/PlatformOutboxSection'
import { ar as platformAr } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform.ar'
import { en as platformEn } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform'

const hoisted = vi.hoisted(() => ({ view: {
  counts: { pending: 2, failed: 1 },
  label: { key: 'platform.outbox.counts', params: { count: 3 } },
  rows: [
    {
      id: 'row-1',
      kind: 'note',
      state: 'failed' as const,
      age: '3 days',
      ageLabel: { key: 'platform.outbox.age', params: { count: 3 } },
      reason: 'schema',
      stale: true,
      retryable: true,
    },
  ],
  staleIds: ['row-1'],
  canDrain: true,
  summary: null,
  progress: '',
  } }))
const view = hoisted.view

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(async () => ({ ok: true, view: hoisted.view })),
  apiSend: vi.fn(async () => ({ ok: true, view: hoisted.view })),
}))

vi.mock('@/lib/offline-writes', () => ({
  usePendingWrites: () => ({ entries: [], flush: vi.fn(async () => undefined) }),
}))

/** One plural branch of an ICU message, with the `#` placeholder taken out. */
function branch(message: string, category: string): string {
  return (message.match(new RegExp(`${category}\\s*\\{([^{}]*)\\}`))?.[1] ?? '')
    .replace('#', '')
    .trim()
}

beforeEach(() => {
  window.localStorage.clear()
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
})

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

it('renders the heading, the counts and the send control in Arabic', async () => {
  render(<PlatformOutboxSection />)

  expect(await screen.findByText(platformAr['platform.outbox.title'])).toBeTruthy()
  expect(screen.getByLabelText(platformAr['platform.outbox.sendLabel'])).toBeTruthy()
  expect(screen.getByText(platformAr['platform.outbox.send'])).toBeTruthy()

  const text = document.body.textContent ?? ''
  // Two writes waiting takes the dual; one refused and one older than a month take the singular.
  const counts = platformAr['platform.outbox.countsStale']
  // The message carries three plurals; the dual is in the waiting one, the singular in the refused.
  expect(text).toContain(branch(counts, 'two'))
  expect(text).toContain(branch(counts.slice(counts.indexOf('{failed')), 'one'))
  expect(text).not.toContain(platformEn['platform.outbox.title'])
})

it('names the queued row state in Arabic instead of printing the view value', async () => {
  render(<PlatformOutboxSection />)
  await screen.findByText(platformAr['platform.outbox.title'])

  const text = document.body.textContent ?? ''
  expect(text).toContain(platformAr['platform.outbox.state.failed'])
  expect(text).not.toContain('failed')
  expect(text).toContain(platformAr['platform.outbox.stale'])
  expect(text).toContain(
    platformAr['platform.outbox.refused'].split('{reason}')[0]!.trim(),
  )
  expect(text).not.toContain(platformEn['platform.outbox.stale'])
})
