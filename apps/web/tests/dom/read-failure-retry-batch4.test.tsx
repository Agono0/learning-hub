/**
 * Three panels whose failure sentence had nothing to press (#2854 category B).
 *
 * Each drew its sentence and stopped. The sentences stay exactly as they were; each now carries a
 * retry beside it, and pressing it runs the read that failed again.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { en as l9 } from '@learning-hub/core/i18n/catalogs/lanes/l9-courses-social'

const { get } = vi.hoisted(() => ({ get: vi.fn() }))
vi.mock('@/lib/transport', () => ({ apiGet: get, apiSend: vi.fn(), apiDelete: vi.fn() }))

import { CourseGradebookPanel } from '@/components/CourseGradebookPanel'
import { LearnerExportPanel } from '@/components/LearnerExportPanel'
import { StudyBuddiesPanel } from '@/components/StudyBuddiesPanel'

const gradebook = {
  categories: [],
  weights: '100%',
  warning: null,
  missing: 'skip',
  total: { percent: null, categories: [], uncategorised: null, warning: null },
  history: [],
}

afterEach(() => {
  cleanup()
  get.mockReset()
})

describe('CourseGradebookPanel', () => {
  it('keeps its sentence, offers the retry, and the retry reads the gradebook again', async () => {
    let reads = 0
    let answers = false
    get.mockImplementation(async (url: string) => {
      if (url.startsWith('/api/curriculum/gradebook')) {
        reads += 1
        if (!answers) throw new Error('boom')
        return gradebook
      }
      return {}
    })
    render(<CourseGradebookPanel courseId={1} />)

    expect(await screen.findByText(l9['l9.gb.error']!)).toBeTruthy()
    const before = reads

    answers = true
    fireEvent.click(screen.getByRole('button', { name: l9['l9.gb.retry']! }))

    await waitFor(() => expect(screen.queryByText(l9['l9.gb.error']!)).toBeNull())
    await waitFor(() => expect(reads).toBeGreaterThan(before))
  })
})

describe('LearnerExportPanel', () => {
  it('keeps its sentence, offers the retry, and the retry reads the export details again', async () => {
    let reads = 0
    let answers = false
    get.mockImplementation(async (url: string) => {
      if (url.startsWith('/api/curriculum/learner-export')) {
        reads += 1
        if (!answers) throw new Error('boom')
        return { format: 'markdown', copyNote: 'A copy of your work.', excludes: [] }
      }
      return {}
    })
    render(<LearnerExportPanel />)

    expect(await screen.findByText(l9['l9.exp.error']!)).toBeTruthy()
    const before = reads

    answers = true
    fireEvent.click(screen.getByRole('button', { name: l9['l9.exp.retry']! }))

    await waitFor(() => expect(screen.queryByText(l9['l9.exp.error']!)).toBeNull())
    await waitFor(() => expect(reads).toBeGreaterThan(before))
  })
})

describe('StudyBuddiesPanel', () => {
  it('keeps its sentence, offers the retry, and the retry reads the pairings again', async () => {
    let reads = 0
    let answers = false
    get.mockImplementation(async (url: string) => {
      if (url.startsWith('/api/social/buddies')) {
        reads += 1
        if (!answers) throw new Error('boom')
        return { pairings: [] }
      }
      return {}
    })
    render(<StudyBuddiesPanel />)

    expect(await screen.findByText(l9['l9.buddies.error']!)).toBeTruthy()
    const before = reads

    answers = true
    fireEvent.click(screen.getByRole('button', { name: l9['l9.buddies.retry']! }))

    await waitFor(() => expect(screen.queryByText(l9['l9.buddies.error']!)).toBeNull())
    await waitFor(() => expect(reads).toBeGreaterThan(before))
  })
})

describe('PairingDetail', () => {
  const pairing = { id: 'p1', courseId: 'c1', state: 'active', buddy: 'sam', incoming: false }

  it('reports a read that failed instead of drawing an empty pairing', async () => {
    get.mockImplementation(async (url: string) => {
      if (url.includes('pairingId=')) throw new Error('boom')
      if (url.startsWith('/api/social/buddies')) return { pairings: [pairing] }
      return {}
    })
    render(<StudyBuddiesPanel />)

    fireEvent.click(await screen.findByRole('button', { name: l9['l9.buddies.share.title']! }))

    expect(await screen.findByTestId('localized-load-failure')).toBeTruthy()
    // The old read drew the share switches missing and "no checks yet": a failed read as an empty
    // pairing. Neither may appear (#7008).
    expect(screen.queryByText(l9['l9.buddies.check.empty']!)).toBeNull()
  })

  it('reports an answer that carries neither field, rather than throwing on the missing list', async () => {
    get.mockImplementation(async (url: string) => {
      if (url.includes('pairingId=')) return {}
      if (url.startsWith('/api/social/buddies')) return { pairings: [pairing] }
      return {}
    })
    render(<StudyBuddiesPanel />)

    fireEvent.click(await screen.findByRole('button', { name: l9['l9.buddies.share.title']! }))

    expect(await screen.findByTestId('localized-load-failure')).toBeTruthy()
    expect(screen.queryByText(l9['l9.buddies.check.empty']!)).toBeNull()
  })
})
