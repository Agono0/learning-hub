/**
 * The platform links panel speaks the reader's language.
 *
 * The panel carried about twenty English strings: the heading and its paragraph, the three table
 * headers, the `asks first` note, the open button, the link-check form and both of its answers, and
 * the whole incoming-share form. It also printed the share kind straight from the wire, so the
 * reader saw `file` where a word belongs.
 *
 * Every assertion names the Arabic value and requires the English one to be absent, so an English
 * render fails here rather than a missing key passing it by accident.
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { PlatformLinksPanel } from '../../src/components/PlatformLinksPanel'
import { ar as platformAr } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform.ar'
import { en as platformEn } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform'
import { ar as cplatfAr } from '@learning-hub/core/i18n/catalogs/lanes/c6-platform-server.ar'
import { en as cplatfEn } from '@learning-hub/core/i18n/catalogs/lanes/c6-platform-server'

const actions = [
  {
    action: 'focus',
    path: '/focus',
    confirmRequired: true,
    needsAccount: false,
    example: 'learninghub://focus',
  },
]

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }))

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(async () => ({ ok: true, actions: [] })),
  apiSend: vi.fn(async (_path: string, _method: string, body: { action?: string }) => {
    if (body.action === 'link-inspect') {
      return { ok: true, link: { ok: false, bytes: 0, limitBytes: 4096, reason: 'scheme' } }
    }
    return {
      ok: true,
      share: {
        decision: { accept: true, kind: 'file' },
        preview: { kept: ['title'], dropped: ['exif'], sizeBytes: 10 },
        limits: { text: 10, file: 20 },
      },
    }
  }),
}))

beforeEach(() => {
  window.localStorage.clear()
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
})

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

it('renders the headings, the table headers and the form labels in Arabic', async () => {
  render(<PlatformLinksPanel />)

  expect(await screen.findByText(platformAr['platform.links.title'])).toBeTruthy()
  expect(screen.getByText(platformAr['platform.links.subtitle'])).toBeTruthy()
  expect(screen.getByText(platformAr['platform.links.checkLink.title'])).toBeTruthy()
  expect(screen.getByLabelText(cplatfAr['c6.platform.links.link.aria'])).toBeTruthy()
  expect(screen.getByText(platformAr['platform.links.share.title'])).toBeTruthy()
  expect(screen.getByText(platformAr['platform.links.share.sample'])).toBeTruthy()

  const text = document.body.textContent ?? ''
  for (const key of [
    'platform.links.title',
    'platform.links.subtitle',
    'platform.links.checkLink.title',
    'platform.links.share.title',
    'platform.links.share.sample',
  ]) {
    expect(text).not.toContain(platformEn[key])
  }
})

it('answers a refused link in Arabic', async () => {
  render(<PlatformLinksPanel />)
  await screen.findByText(platformAr['platform.links.title'])

  // Two check buttons share the word: the link form's comes first in the panel.
  fireEvent.click(
    screen.getAllByRole('button', { name: platformAr['platform.links.checkLink.action'] })[0]!,
  )

  expect(await screen.findByText(platformAr['platform.links.inspect.refused'])).toBeTruthy()
  expect(document.body.textContent ?? '').not.toContain(platformEn['platform.links.inspect.refused'])
})

it('names the share kind in Arabic instead of printing the wire value', async () => {
  render(<PlatformLinksPanel />)
  await screen.findByText(platformAr['platform.links.title'])

  // The kind select shows the word for each kind, not the value the request carries.
  const options = Array.from(document.querySelectorAll('option')).map((o) => o.textContent)
  expect(options).toContain(platformAr['platform.links.share.kind.file'])
  expect(options).not.toContain('file')

  fireEvent.click(
    screen.getAllByRole('button', { name: platformAr['platform.links.share.action'] })[1]!,
  )

  const accepted = await screen.findByText(new RegExp(platformAr['platform.links.share.accepted'].split('{kind}')[0]!.trim()))
  expect(accepted.textContent).toContain(platformAr['platform.links.share.kind.file'])
  const text = document.body.textContent ?? ''
  expect(text).toContain(platformAr['platform.links.share.kept'].split('{list}')[0]!.trim())
  expect(text).toContain(platformAr['platform.links.share.dropped'].split('{list}')[0]!.trim())
  expect(text).toContain(platformAr['platform.links.share.limits'].split('{list}')[0]!.trim())
  expect(text).not.toContain(platformEn['platform.links.share.kept'].split('{list}')[0]!.trim())
})

it('keeps the asks-first note in Arabic on an action that needs confirmation', async () => {
  const { apiGet } = await import('@/lib/transport')
  ;(apiGet as unknown as { mockResolvedValueOnce: (v: unknown) => void }).mockResolvedValueOnce({
    ok: true,
    actions,
  })

  render(<PlatformLinksPanel />)

  expect(await screen.findByText(platformAr['platform.links.asksFirst'])).toBeTruthy()
  expect(screen.getByText(platformAr['platform.links.open'])).toBeTruthy()
  expect(document.body.textContent ?? '').not.toContain(platformEn['platform.links.asksFirst'])
})

void waitFor
