/**
 * A control that cannot act yet says so, instead of doing nothing (#2949).
 *
 * The sweep that drove 203 pages pressed one control per page and found sixty where nothing
 * changed. Two of those are the same shape, and this test pins the shape: a primary button stays
 * enabled while its required fields are empty, and its handler returns early in silence. A press
 * therefore changes nothing on the screen and asks the server nothing, which is indistinguishable
 * from a dead control to the person pressing it - and to the sweep.
 *
 * The fix is not a message: the button is disabled until it can do the thing, so the state is
 * visible before the press rather than after it.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as plannerEn } from '@learning-hub/core/i18n/catalogs/lanes/pln-workload'
import { en as resurfaceEn } from '@learning-hub/core/i18n/catalogs/lanes/t7-ambient-resurface'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: stub.get, apiSend: stub.send }
})

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({
    locale: 'en',
    dir: 'ltr',
    t: (key: string, vars?: Record<string, unknown>) => {
      const template = plannerEn[key] ?? resurfaceEn[key] ?? key
      if (!vars) return template
      return Object.entries(vars).reduce(
        (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
        template,
      )
    },
  }),
}))

import { DeadlinesCard } from '../../src/components/planner/DeadlinesCard'
import { ExcerptsPanel } from '../../src/components/ExcerptsPanel'

beforeEach(() => {
  window.localStorage.clear()
  stub.get.mockReset()
  stub.send.mockReset()
  stub.get.mockResolvedValue({ deadlines: [], bindingId: null })
  stub.send.mockResolvedValue({ deadlines: [], bindingId: null })
})
afterEach(cleanup)

function renderWith(node: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}>{node}</QueryClientProvider>)
}

describe('a control that cannot act yet says so', () => {
  it('a deadline is only addable once it has a name and a day', async () => {
    renderWith(<DeadlinesCard />)
    const add = screen.getByText(plannerEn['pln.deadlines.add']!).closest('button')!
    await waitFor(() => expect(add.hasAttribute('disabled')).toBe(true))

    fireEvent.change(screen.getByLabelText(plannerEn['pln.deadlines.label']!), {
      target: { value: 'Thesis chapter 2' },
    })
    expect(add.hasAttribute('disabled')).toBe(true)

    fireEvent.change(screen.getByLabelText(plannerEn['pln.deadlines.day']!), {
      target: { value: '2026-12-20' },
    })
    await waitFor(() => expect(add.hasAttribute('disabled')).toBe(false))
  })

  it('a source is only savable once it has text', () => {
    renderWith(<ExcerptsPanel />)
    const save = screen.getByText(resurfaceEn['t7.excerpts.saveSource']!).closest('button')!
    expect(save.hasAttribute('disabled')).toBe(true)

    fireEvent.change(screen.getByLabelText(resurfaceEn['t7.excerpts.sourceText']!), {
      target: { value: 'Spacing beats cramming.' },
    })
    expect(save.hasAttribute('disabled')).toBe(false)
  })
})
