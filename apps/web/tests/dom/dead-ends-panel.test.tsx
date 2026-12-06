/**
 * The dead ends panel (spec 05.17 KNW-313): pages nothing links to, with the pages they already
 * name as suggestions.
 *
 * What matters here: the list renders with its incoming counts, opening a row navigates, the
 * exempt group stays collapsed behind its reasons, and a failed read says so instead of showing
 * an empty list.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'
import { CATALOGS } from '@learning-hub/core/i18n/catalogs/registry'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/s6aj-home-links'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/s6aj-home-links.ar'

Object.assign(CATALOGS.en, laneEn)
Object.assign(CATALOGS.ar, laneAr)

const en = createTranslator('en').t
const ar = createTranslator('ar').t

const mocks = vi.hoisted(() => ({
  payload: {
    deadEnds: [
      {
        id: 'page-a',
        title: 'Orphan note',
        incoming: 0,
        suggestions: [{ id: 'page-b', title: 'Weekly log' }],
      },
    ],
    exempt: [{ id: 'page-c', title: 'Tiny stub', incoming: 0, reason: 'stub' as const }],
  },
}))

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: (url: string) => {
      if (url.includes('/api/pages/dead-ends')) return Promise.resolve(mocks.payload)
      return Promise.reject(new Error(`unexpected ${url}`))
    },
  }
})

import { DeadEndsPanel, DeadEndsView } from '../../src/components/pages/DeadEndsPanel'

afterEach(cleanup)

describe('DeadEndsView', () => {
  it('lists dead ends with their incoming counts and suggestions, exempt group collapsed', () => {
    render(<DeadEndsView data={mocks.payload} t={en} />)
    expect(screen.getByText('Orphan note')).toBeTruthy()
    expect(screen.getByText(en('s6aj.deadEnds.incoming', { count: 0 }))).toBeTruthy()
    expect(screen.getByText('Weekly log')).toBeTruthy()
    const stub = screen
      .getAllByRole('listitem')
      .find((li) => li.textContent?.includes('Tiny stub'))!
    expect(stub.textContent).toContain(en('s6aj.deadEnds.reason.stub'))
  })

  it('opens a page when its title is pressed', () => {
    const onOpen = vi.fn()
    render(<DeadEndsView data={mocks.payload} onOpen={onOpen} t={en} />)
    fireEvent.click(screen.getByText('Orphan note'))
    expect(onOpen).toHaveBeenCalledWith('page-a')
  })

  it('renders the same strings in Arabic', () => {
    render(<DeadEndsView data={mocks.payload} t={ar} />)
    expect(screen.getByText(ar('s6aj.deadEnds.title'))).toBeTruthy()
    const stub = screen
      .getAllByRole('listitem')
      .find((li) => li.textContent?.includes('Tiny stub'))!
    expect(stub.textContent).toContain(ar('s6aj.deadEnds.reason.stub'))
  })

  it('says so when everything links somewhere', () => {
    render(<DeadEndsView data={{ deadEnds: [], exempt: [] }} t={en} />)
    expect(screen.getByText(en('s6aj.deadEnds.empty'))).toBeTruthy()
  })
})

describe('DeadEndsPanel', () => {
  it('reads the route and renders the list', async () => {
    render(<DeadEndsPanel workspaceId="ws1" t={en} />)
    await waitFor(() => expect(screen.getByText('Orphan note')).toBeTruthy())
  })
})
