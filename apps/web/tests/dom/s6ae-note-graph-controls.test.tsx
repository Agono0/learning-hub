/**
 * The graph view carries its controls cluster (KNW-360/361/365; S6-AE, owner decision at 21:12 on
 * 4 Dec): the filter narrows the drawn pages through the core matcher, groups and display options
 * are mounted with it, and the list alternative swaps the SVG for a readable list.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createTranslator, layerCatalogs } from '@learning-hub/core/i18n'
import { en as wiringEn } from '@learning-hub/core/i18n/catalogs/lanes/wiring-S6-AE'
import { ar as wiringAr } from '@learning-hub/core/i18n/catalogs/lanes/wiring-S6-AE.ar'

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: (locale?: string) =>
    createTranslator(locale ?? 'en', layerCatalogs({ en: wiringEn, ar: wiringAr })),
}))
vi.mock('@/lib/notes-actions', () => ({ resolveWorkspaceId: async () => 'ws-1' }))
vi.mock('@/lib/pages-api', () => ({
  pagesRequest: async (path: string) => {
    if (path !== 'pages/graph') throw new Error(`unexpected ${path}`)
    return {
      nodes: [
        { id: 'a', title: 'Alpha', degree: 1, kind: 'doc', createdAt: null, updatedAt: null },
        { id: 'b', title: 'Beta', degree: 1, kind: 'doc', createdAt: null, updatedAt: null },
      ],
      edges: [{ from: 'a', to: 'b', weight: 1 }],
    }
  },
}))
vi.mock('@/components/knowledge/LocalGraph', () => ({ LocalGraph: () => null }))
vi.mock('@/components/knowledge/AlternateRoutesPanel', () => ({
  AlternateRoutesPanel: () => null,
}))

import { NoteGraphView } from '../../src/components/pages/NoteGraphView'

afterEach(() => cleanup())

describe('the graph controls cluster', () => {
  it('mounts the filter, the groups and the display options', async () => {
    render(<NoteGraphView />)
    await waitFor(() => expect(screen.getByTestId('graph-filter-panel')).toBeTruthy())
    expect(screen.getByText('Groups')).toBeTruthy()
    expect(screen.getByText('Display')).toBeTruthy()
  })

  it('draws only the pages the filter keeps', async () => {
    render(<NoteGraphView />)
    await waitFor(() => expect(document.querySelectorAll('svg circle').length).toBe(2))
    fireEvent.click(screen.getByRole('button', { name: 'Add condition' }))
    const value = document.querySelector(
      '[data-testid="graph-filter-panel"] input[type="text"], [data-testid="graph-filter-panel"] input:not([type])',
    ) as HTMLInputElement
    expect(value).toBeTruthy()
    fireEvent.change(value, { target: { value: 'Alpha' } })
    await waitFor(() => expect(document.querySelectorAll('svg circle').length).toBe(1))
  })

  it('swaps the graph for the list alternative', async () => {
    render(<NoteGraphView />)
    await waitFor(() => expect(document.querySelectorAll('svg circle').length).toBe(2))
    fireEvent.click(screen.getByRole('button', { name: 'List' }))
    await waitFor(() => expect(screen.getByTestId('note-graph-list')).toBeTruthy())
    expect(screen.getByTestId('note-graph-list').textContent).toContain('Alpha')
    expect(screen.getByTestId('note-graph-list').textContent).toContain('Beta')
    expect(document.querySelector('svg')).toBeNull()
  })
})
