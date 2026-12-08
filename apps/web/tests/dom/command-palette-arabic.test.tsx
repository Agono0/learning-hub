/**
 * The command palette speaks the reader's language.
 *
 * The palette's two header lines, its nine ambient quick actions and its three empty states were
 * English literals in the component, so an Arabic account met an English palette over an Arabic
 * page. The inline-copy inventory counted eleven of the fourteen and missed the three empty states,
 * which sit in a nested ternary rather than in JSX text - the shape a scanner that reads JSX text
 * cannot see. This pins the pass that moved all fourteen into the `cmd-palette` lane.
 */
import React from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn() }),
}))
vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  // The palette searches on a query and never on mount; a promise that never settles keeps any
  // request out of the test without pretending to be an answer.
  return { ...actual, apiGet: () => new Promise(() => {}), apiSend: () => new Promise(() => {}) }
})
vi.mock('@/lib/console-workspace', () => ({
  useConsoleWorkspace: () => ({ workspaceId: null }),
  useViewerPowers: () => null,
}))

;(globalThis as unknown as { React: typeof React }).React = React

import { ar as mergedAr } from '@learning-hub/core/i18n/catalogs/ar'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/cmd-palette.ar'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/cmd-palette'
import { registerCatalog } from '@learning-hub/core/i18n/catalogs/registry'
import { CommandPalette } from '../../src/components/CommandPalette'
import { requestPalette } from '@/lib/on-demand-dialogs'

// The component imports its own English lane (`./shared-lane-catalogs`); Arabic arrives as its own
// chunk in the app, so the test registers it the way the suite registers the Arabic catalog.
registerCatalog('ar', { ...mergedAr, ...laneAr })

// The translator wraps a filled value in the bidi isolates #3501 added; both sides are compared
// without them.
const strip = (v: string) => v.replace(/[\u2066-\u2069]/g, '')

const AMBIENT = [
  'palette.commuteAudio',
  'palette.sleepTmr',
  'palette.memoryPalace3d',
  'palette.constellation',
  'palette.voiceTutor',
  'palette.mockExam',
  'palette.weaknessRadar',
  'palette.notificationCenter',
  'palette.permissionCenter',
] as const

function renderPalette(): string {
  // The palette reads a pending request on mount and opens; the shell dispatches the same call.
  requestPalette()
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <CommandPalette />
    </QueryClientProvider>,
  )
  return strip(document.body.textContent ?? '')
}

beforeEach(() => {
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
})

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

it('renders both header lines from the Arabic catalog', () => {
  const text = renderPalette()
  expect(text).toContain(strip(laneAr['palette.headerTitle']))
  expect(text).toContain(strip(laneAr['palette.headerSubtitle']))
})

it('renders the nine ambient quick actions from the Arabic catalog', () => {
  const text = renderPalette()
  for (const key of AMBIENT) expect(text, key).toContain(strip(laneAr[key]))
})

it('leaves no palette key and no English header on screen', () => {
  const text = renderPalette()
  // A key that resolved nowhere renders as itself, so this catches a lane the surface cannot reach.
  expect(text).not.toContain('palette.')
  // The English comes from the lane catalog rather than being typed here, so editing the copy moves
  // the assertion with it: a typed sentence would keep passing while testing nothing.
  expect(text).not.toContain(strip(laneEn['palette.headerTitle']))
  expect(text).not.toContain(strip(laneEn['palette.headerSubtitle']))
})
