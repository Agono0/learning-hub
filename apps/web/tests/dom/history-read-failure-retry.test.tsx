/**
 * `pages/HistoryPanel` had one `failed` flag for the version read and for six other operations
 * (#2854). A retry beside that flag would have cleared a sentence about a failed cleanup by
 * re-reading the versions, so the flag is split: the read gets the retry, the actions keep their
 * sentence, and the empty sentence waits until the read has answered.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'

const t = createTranslator('en').t

const { get } = vi.hoisted(() => ({ get: vi.fn() }))
vi.mock('@/lib/transport', () => ({ apiGet: get, apiSend: vi.fn(), apiDelete: vi.fn() }))

import { HistoryPanel } from '@/components/pages/HistoryPanel'

afterEach(() => {
  cleanup()
  get.mockReset()
})

const renderPanel = () => render(<HistoryPanel workspaceId="w1" pageId="p1" t={t as never} />)

describe('a version read that failed', () => {
  it('says the read failed and offers the retry, and does not claim the page has no versions', async () => {
    get.mockImplementation(async () => {
      throw new Error('boom')
    })
    renderPanel()

    expect(await screen.findByText(t('history.failed'))).toBeTruthy()
    expect(screen.getByRole('button', { name: t('history.retry') })).toBeTruthy()
    // The class-A half: a failed read is not "no earlier versions of this page yet".
    expect(screen.queryByText(t('history.empty'))).toBeNull()
  })

  it('runs the read again, and the answered state replaces the failure', async () => {
    let reads = 0
    let answers = false
    get.mockImplementation(async (path: string) => {
      if (path.startsWith('/api/pages/p1/history')) {
        reads += 1
        if (!answers) throw new Error('boom')
        return { versions: [], hasMore: false }
      }
      return {}
    })
    renderPanel()

    await screen.findByText(t('history.failed'))
    const before = reads

    answers = true
    fireEvent.click(screen.getByRole('button', { name: t('history.retry') }))

    await waitFor(() => expect(screen.queryByText(t('history.failed'))).toBeNull())
    await waitFor(() => expect(screen.getByText(t('history.empty'))).toBeTruthy())
    expect(reads).toBeGreaterThan(before)
  })
})

describe('an action that failed', () => {
  it('keeps its sentence and gets no retry, because re-reading versions is not what failed', async () => {
    get.mockImplementation(async (path: string) => {
      if (path.startsWith('/api/pages/p1/history/retention')) throw new Error('boom')
      if (path.startsWith('/api/pages/p1/history')) return { versions: [], hasMore: false }
      return {}
    })
    renderPanel()

    await screen.findByText(t('history.empty'))
    fireEvent.click(screen.getByText(t('history.cleanup')))

    expect(await screen.findByText(t('history.failed'))).toBeTruthy()
    expect(screen.queryByRole('button', { name: t('history.retry') })).toBeNull()
  })

  it('clears its sentence when the same action runs again and lands', async () => {
    let retentionAnswers = false
    get.mockImplementation(async (path: string) => {
      if (path.startsWith('/api/pages/p1/history/retention')) {
        if (!retentionAnswers) throw new Error('boom')
        return { remove: [], kept: 0 }
      }
      if (path.startsWith('/api/pages/p1/history')) return { versions: [], hasMore: false }
      return {}
    })
    renderPanel()

    await screen.findByText(t('history.empty'))
    fireEvent.click(screen.getByText(t('history.cleanup')))
    await screen.findByText(t('history.failed'))

    retentionAnswers = true
    fireEvent.click(screen.getByText(t('history.cleanup')))

    await waitFor(() => expect(screen.queryByText(t('history.failed'))).toBeNull())
    await waitFor(() => expect(screen.getByText(t('history.cleanup-none'))).toBeTruthy())
  })
})
