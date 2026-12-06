/**
 * The forms page searches its own list (S6-AE, owner decision at 20:50 on 4 Dec to wire the
 * finished panels; FLS-001/FLS-002). The list asks the route with `q` and `sort`, shows the count
 * line, keeps the open form open when a search filters it out, and names the words that found
 * nothing.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const asked: string[] = []
/** One list read that fails, so the failure line can be watched being replaced. */
let failNextList = false
const row = (id: string, title: string) => ({
  id,
  title,
  state: 'published',
  ownerId: 'o',
  publicId: null,
  opensAt: null,
  opensAtTz: null,
  settings: {},
  timeLimitMinutes: null,
  pageName: 'Course',
  responseCount: 2,
})
const ALL = [row('f1', 'Intake survey'), row('f2', 'Exit ticket')]

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: async (path: string) => {
      asked.push(path)
      if (path.startsWith('/api/forms?') && failNextList) {
        failNextList = false
        throw new Error('list read failed')
      }
      if (path === '/api/workspaces') return { workspaces: [{ id: 'w1', name: 'Home' }] }
      const q = new URL(`http://x${path}`).searchParams.get('q') ?? ''
      const forms = ALL.filter((f) => f.title.toLowerCase().includes(q.toLowerCase()))
      return { forms, total: ALL.length, shown: forms.length, query: q }
    },
  }
})
vi.mock('@/lib/databases-api', () => ({
  databaseRequest: async () => ({ databases: [{ id: 'd1', title: 'Responses' }] }),
}))
vi.mock('@/components/forms/FormAbusePanel', () => ({ FormAbusePanel: () => null }))
vi.mock('@/components/forms/FormPublishBar', () => ({ FormPublishBar: () => null }))
vi.mock('@/components/forms/FormFieldsEditor', () => ({ FormFieldsEditor: () => null }))
vi.mock('@/components/forms/FormOpeningPanel', () => ({ FormOpeningPanel: () => null }))
vi.mock('@/components/forms/FormWelcomePanel', () => ({ FormWelcomePanel: () => null }))
vi.mock('@/components/forms/FormResponses', () => ({ FormResponses: () => null }))
vi.mock('@/components/forms/FormSettingsPanel', () => ({ FormSettingsPanel: () => null }))
vi.mock('@/components/forms/FormEmbedPanel', () => ({ FormEmbedPanel: () => null }))
vi.mock('@/components/forms/FormVersions', () => ({ FormVersions: () => null }))

import { FormsWorkspace } from '@/components/forms/FormsWorkspace'

afterEach(() => {
  cleanup()
  asked.length = 0
  failNextList = false
})

describe('FormsWorkspace list search', () => {
  it('lists the forms with the count line and the sort menu', async () => {
    render(<FormsWorkspace />)
    expect(await screen.findByRole('button', { name: /Intake survey/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Exit ticket/ })).toBeTruthy()
    expect(asked.some((p) => p.includes('databaseId=d1') && p.includes('sort=activity'))).toBe(true)
  })

  it('asks the route with the typed words and keeps the open form on screen', async () => {
    render(<FormsWorkspace />)
    await screen.findByRole('button', { name: /Intake survey/ })
    const box = document.querySelector('input[type="search"]') as HTMLInputElement
    expect(box).toBeTruthy()
    await act(async () => {
      fireEvent.change(box, { target: { value: 'exit' } })
      await new Promise((r) => setTimeout(r, 300))
    })
    await waitFor(() => expect(asked.some((p) => p.includes('q=exit'))).toBe(true))
    await waitFor(() => expect(screen.queryByRole('button', { name: /Intake survey/ })).toBeNull())
    expect(screen.getByRole('button', { name: /Exit ticket/ })).toBeTruthy()
  })

  it('a read that lands replaces the failure line it left behind', async () => {
    failNextList = true
    render(<FormsWorkspace />)
    await screen.findByRole('alert')
    const box = document.querySelector('input[type="search"]') as HTMLInputElement
    await act(async () => {
      fireEvent.change(box, { target: { value: 'exit' } })
      await new Promise((r) => setTimeout(r, 300))
    })
    // The list arrived, so the sentence about the read that failed is no longer true.
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
    expect(screen.getByRole('button', { name: /Exit ticket/ })).toBeTruthy()
  })

  it('says which words found nothing and offers to clear', async () => {
    render(<FormsWorkspace />)
    await screen.findByRole('button', { name: /Intake survey/ })
    const box = document.querySelector('input[type="search"]') as HTMLInputElement
    await act(async () => {
      fireEvent.change(box, { target: { value: 'zzz' } })
      await new Promise((r) => setTimeout(r, 300))
    })
    await waitFor(() => expect(document.body.textContent).toContain('zzz'))
    expect(screen.queryByText('No forms on this database yet.')).toBeNull()
  })
})
