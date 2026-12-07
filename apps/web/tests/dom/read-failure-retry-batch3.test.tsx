/**
 * Three panels whose failure sentence had nothing to press (#2854 category B).
 *
 * Each drew its sentence and stopped. The sentences stay exactly as they were; each now carries a
 * retry beside it, and pressing it runs the read again. The two admin panels return early on
 * failure, so the retry sits in that early return next to the callout rather than reshaping it.
 * `NotesExportPanel` disables its export button until the notes have answered, so the retry has to
 * leave that button disabled until a read answers.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'
import { en as principalsEn } from '@learning-hub/core/i18n/catalogs/lanes/l5e-principals'
import { en as notesEn } from '@learning-hub/core/i18n/catalogs/lanes/l6b-reading-panels'
import { en as adminEn } from '@learning-hub/core/i18n/catalogs/lanes/l7-forms-export'

const t = createTranslator('en').t

const { get } = vi.hoisted(() => ({ get: vi.fn() }))
vi.mock('@/lib/transport', () => ({ apiGet: get, apiSend: vi.fn(), apiDelete: vi.fn() }))

import { NotesExportPanel } from '@/components/reading/NotesExportPanel'
import { WorkspacePrincipalsStudio } from '@/components/WorkspacePrincipalsStudio'
import { DangerZonePanel } from '@/components/workspace-admin/DangerZonePanel'

afterEach(() => {
  cleanup()
  get.mockReset()
})

describe('NotesExportPanel', () => {
  it('keeps its sentence, offers the retry, and disables the export until a read answers', async () => {
    let highlights = 0
    let answers = false
    get.mockImplementation(async (url: string) => {
      if (url.startsWith('/api/highlights')) {
        highlights += 1
        if (!answers) throw new Error('boom')
        return { highlights: [{ id: 1, text: 'A line worth keeping', note: null, triaged: 0 }] }
      }
      return {}
    })
    render(<NotesExportPanel />)

    expect(await screen.findByText(notesEn['l6b.notes.loadError']!)).toBeTruthy()
    const exportButton = screen.getByRole('button', { name: 'Markdown' }) as HTMLButtonElement
    expect(exportButton.disabled).toBe(true)

    answers = true
    fireEvent.click(screen.getByRole('button', { name: notesEn['l6b.notes.retry']! }))

    // The click alone does not make the export runnable: only an answered read does.
    expect((screen.getByRole('button', { name: 'Markdown' }) as HTMLButtonElement).disabled).toBe(
      true,
    )
    await waitFor(() => expect(screen.queryByText(notesEn['l6b.notes.loadError']!)).toBeNull())
    await waitFor(() =>
      expect((screen.getByRole('button', { name: 'Markdown' }) as HTMLButtonElement).disabled).toBe(
        false,
      ),
    )
    expect(highlights).toBe(2)
  })
})

describe('WorkspacePrincipalsStudio', () => {
  it('keeps its sentence, offers the retry, and the retry reads the members again', async () => {
    let principalReads = 0
    let answers = false
    get.mockImplementation(async (url: string) => {
      if (url.startsWith('/api/admin/workspaces')) {
        return { workspaces: [{ id: 'w1', name: 'Acme' }] }
      }
      if (url.startsWith('/api/workspace/principals')) {
        principalReads += 1
        if (!answers) throw new Error('boom')
        return { principals: [] }
      }
      if (url.startsWith('/api/billing/summary')) return { seats: { used: 0, limit: 25 } }
      if (url.startsWith('/api/me/access')) {
        return { role: 'admin', revision: 1, canRead: true, canWrite: true, readOnly: false }
      }
      return {}
    })
    render(<WorkspacePrincipalsStudio />)

    expect(await screen.findByText(principalsEn['principals.failed']!)).toBeTruthy()
    const readsBefore = principalReads

    answers = true
    fireEvent.click(screen.getByRole('button', { name: principalsEn['principals.retry']! }))

    await waitFor(() => expect(screen.queryByText(principalsEn['principals.failed']!)).toBeNull())
    await waitFor(() => expect(principalReads).toBeGreaterThan(readsBefore))
  })
})

describe('DangerZonePanel', () => {
  const renderPanel = () =>
    render(
      <DangerZonePanel
        workspaceId="w1"
        workspaceName="Acme"
        members={[] as never}
        selfMemberId={null}
        t={t as never}
        reload={() => {}}
      />,
    )

  it('keeps its sentence, offers the retry, and the retry reads the workspace again', async () => {
    let deleteStateReads = 0
    let answers = false
    get.mockImplementation(async (url: string) => {
      if (url === '/api/admin/workspace/delete') {
        deleteStateReads += 1
        if (!answers) throw new Error('boom')
        return { workspace: null, pending: null }
      }
      if (url === '/api/workspaces') {
        if (!answers) throw new Error('boom')
        return { workspaces: [] }
      }
      return {}
    })
    renderPanel()

    expect(await screen.findByText(adminEn['l7.admin.common.error']!)).toBeTruthy()
    const readsBefore = deleteStateReads

    answers = true
    fireEvent.click(screen.getByRole('button', { name: adminEn['l7.admin.common.retry']! }))

    await waitFor(() => expect(deleteStateReads).toBeGreaterThan(readsBefore))
    await waitFor(() => expect(screen.queryByText(adminEn['l7.admin.common.error']!)).toBeNull())
  })
})
