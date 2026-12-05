/**
 * Spec 05.23 KNW-371/KNW-373 on /notes/graph/history.
 *
 * First case: the page's mount effect resolved the workspace and read the growth statistics, and
 * its catch ran setFailed(false), so a failure left a slider, no graph, no statistics and no
 * message. Only the date load could raise the alert. The case below rejects the workspace resolve
 * and asserts the alert is on screen; on a tree where the catch still sets false it fails.
 *
 * Second case: the chart drew links and pages each normalised to its own maximum, so the two lines
 * were not on one scale and their crossings meant nothing. With one month of 100 links and 1 page,
 * a shared scale puts the pages point near the floor and its own scale puts it on the ceiling.
 */
import React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'

vi.mock('@/lib/notes-actions', () => ({
  resolveWorkspaceId: () => Promise.reject(new Error('offline')),
}))

vi.mock('@/lib/pages-api', () => ({
  pagesRequest: () => Promise.reject(new Error('offline')),
}))

import { GraphHistory } from '../../src/components/graph/GraphHistory'
import { GrowthStats, type GrowthPointRow } from '../../src/components/graph/GrowthStats'

const POINTS: GrowthPointRow[] = [
  {
    month: '2026-01',
    pages: 1,
    links: 100,
    avgLinksPerPage: 100,
    linksAddedThisWeek: 25,
    incomplete: false,
  },
  {
    month: '2026-02',
    pages: 1,
    links: 100,
    avgLinksPerPage: 100,
    linksAddedThisWeek: 25,
    incomplete: false,
  },
]

const t = (key: string) => key

describe('/notes/graph/history', () => {
  it('says the history could not be read when the first request fails', async () => {
    render(<GraphHistory locale="en" />)
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('The history could not be read.')
    })
  })

  it('draws links and pages on one scale', () => {
    const { container } = render(<GrowthStats t={t} points={POINTS} onExportCsv={() => {}} />)
    const paths = container.querySelectorAll('svg path')
    expect(paths).toHaveLength(2)
    // Second path is the pages series; its last point is the floor of a shared scale, not the top.
    const lastPoint = paths[1].getAttribute('d')?.split(' ').pop() ?? ''
    const y = Number(lastPoint.split(',')[1])
    expect(Number.isFinite(y)).toBe(true)
    expect(y).toBeGreaterThan(100)
  })
})
