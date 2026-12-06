/**
 * /diagnostics/platform-server in Arabic (lane S43, s4-english-leftovers).
 *
 * The page and its probe panel were "plain English on purpose"; they still appeared inside an
 * Arabic interface. Mounted here in `ar` on the error state (header, pending/error copy, boundary
 * messages) and with the probe panel's inputs visible. No English `s4.el.*` value and no
 * Latin-only sentence may survive, machine tokens (paths, methods, statuses) excepted.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core/i18n'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers.ar'

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => createTranslator('ar', { ar: laneAr, en: laneEn }),
}))
vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'ar' }))
vi.mock('@/lib/transport', () => ({
  apiGet: () => Promise.reject(new Error('network down')),
}))

import PlatformServerDiagnosticsPage from '../../app/diagnostics/platform-server/page'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'

/** Machine tokens allowed to stay in Latin letters. */
const ALLOWED = [
  'GET',
  'POST',
  '/api/platform/server-surface',
  '503',
  'http://localhost:3000',
  'localhost',
]

function latinOnlySentences(root: HTMLElement): string[] {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const found: string[] = []
  for (let n = walker.nextNode(); n !== null; n = walker.nextNode()) {
    let text = (n.textContent ?? '').trim()
    for (const word of ALLOWED) text = text.split(word).join('')
    if (/[A-Za-z]{2,}\s+[A-Za-z]{2,}/.test(text) && !/[؀-ۿ]/.test(text)) found.push(text)
  }
  return found
}

function englishLaneValuesIn(root: HTMLElement): string[] {
  const body = root.textContent ?? ''
  const attrs = Array.from(root.querySelectorAll('[placeholder],[aria-label]')).map(
    (el) => `${el.getAttribute('placeholder') ?? ''} ${el.getAttribute('aria-label') ?? ''}`,
  )
  const hay = `${body} ${attrs.join(' ')}`
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  // A value whose Arabic translation keeps the same Latin run (brand lists) is not a leftover.
  const arStripped = new Set(Object.values(laneAr).map(stripIsolates))
  return Object.values(laneEn).filter(
    (value) =>
      !value.includes('{') &&
      /[A-Za-z]/.test(value) &&
      !arStripped.has(stripIsolates(value)) &&
      new RegExp(`\\b${esc(value)}\\b`).test(hay),
  )
}

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

describe('/diagnostics/platform-server in Arabic', () => {
  it('renders the error state and probe inputs with no English UI sentence', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const { container } = render(
      <QueryClientProvider client={qc}>
        <PlatformServerDiagnosticsPage />
      </QueryClientProvider>,
    )
    await screen.findByText(laneAr['s4.el.platformServer.error']!)
    expect(container.textContent).toContain(laneAr['s4.el.platformServer.title']!)
    expect(container.textContent).toContain(laneAr['s4.el.probe.title']!)
    expect(englishLaneValuesIn(container)).toEqual([])
    expect(latinOnlySentences(container)).toEqual([])
  })
})
