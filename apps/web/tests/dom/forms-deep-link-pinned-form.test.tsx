/**
 * A link to a form opens that form (RLK-001 rule 5). The link names a form, not the workspace and
 * database it lives in, so the page has to ask where the form is instead of loading the first
 * workspace and database it lists - otherwise a link to a form in the second workspace opens a
 * different form, or an empty database, and says nothing about it.
 *
 * The four cases below are the ones a reader would notice: the named form is the one on screen, the
 * list's default selection does not quietly replace it, a form that is gone says so, and a notice's
 * `?tab=embed` link is honoured (the tab renders, so the link's allow-list has to know about it).
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { en as hub } from '@learning-hub/core/i18n/catalogs/lanes/online-hub'
import { en as s6aj } from '@learning-hub/core/i18n/catalogs/lanes/s6aj-home-links'
import { en as s6e } from '@learning-hub/core/i18n/catalogs/lanes/s6e-workspace-rules'

const asked: string[] = []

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
  pageName: hub['online.hub.library.panel.publish.type.course'],
  responseCount: 0,
})

/** f1 lives in the first workspace, f2 in the second: the whole point of the test. */
const d1Rows = [row('f1', 'Intake survey')]
let d2Rows = [row('f2', 'Exit ticket')]

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: async (path: string) => {
      asked.push(path)
      if (path === '/api/workspaces') {
        // The form lookup is the cheap one and answers first, as it would in practice; the delay
        // keeps that ordering fixed instead of leaving it to whichever promise settles first.
        await new Promise((r) => setTimeout(r, 5))
        return {
          workspaces: [
            { id: 'w1', name: s6aj['s6aj.home.landing.home'] },
            { id: 'w2', name: hub['online.hub.library.panel.publish.type.course'] },
          ],
        }
      }
      // The lookup the link makes: where does this form live?
      if (path === '/api/forms/f2')
        return { form: { id: 'f2', workspaceId: 'w2', databaseId: 'd2', title: 'Exit ticket' } }
      if (path.startsWith('/api/forms/')) throw new Error(s6e['s6e.rules.surface.notFound'])
      if (path.startsWith('/api/forms?')) {
        const databaseId = new URL(`http://x${path}`).searchParams.get('databaseId') ?? ''
        const forms = databaseId === 'd2' ? d2Rows : databaseId === 'd1' ? d1Rows : []
        return { forms, total: forms.length, shown: forms.length, query: '' }
      }
      return {}
    },
  }
})
vi.mock('@/lib/databases-api', () => ({
  databaseRequest: async (_kind: string, workspaceId: string) => ({
    databases:
      workspaceId === 'w2'
        ? [{ id: 'd2', title: 'Course responses' }]
        : [{ id: 'd1', title: 'Home responses' }],
  }),
}))
vi.mock('@/components/forms/FormAbusePanel', () => ({ FormAbusePanel: () => null }))
vi.mock('@/components/forms/FormPublishBar', () => ({ FormPublishBar: () => null }))
vi.mock('@/components/forms/FormOpeningPanel', () => ({ FormOpeningPanel: () => null }))
vi.mock('@/components/forms/FormWelcomePanel', () => ({ FormWelcomePanel: () => null }))
vi.mock('@/components/forms/FormResponses', () => ({ FormResponses: () => null }))
vi.mock('@/components/forms/FormSettingsPanel', () => ({ FormSettingsPanel: () => null }))
vi.mock('@/components/forms/FormVersions', () => ({ FormVersions: () => null }))
vi.mock('@/components/forms/FormFieldsEditor', () => ({
  FormFieldsEditor: ({ formId }: { formId: string }) => <div>fields for {formId}</div>,
}))
vi.mock('@/components/forms/FormEmbedPanel', () => ({
  FormEmbedPanel: ({ formId }: { formId: string }) => <div>embed panel for {formId}</div>,
}))

import { FormsWorkspace } from '@/components/forms/FormsWorkspace'

/** The page reads its query string at mount, so the address has to be set before render. */
const visit = (search: string) => window.history.replaceState({}, '', `/${search}`)
const formPicker = () => screen.getByLabelText(s6e['s6e.rules.surface.form'], { selector: 'select' }) as HTMLSelectElement

afterEach(() => {
  cleanup()
  asked.length = 0
  d2Rows = [row('f2', 'Exit ticket')]
  visit('')
})

describe('a link to a form', () => {
  it('loads the workspace and database the form lives in, not the first ones listed', async () => {
    visit('?form=f2')
    render(<FormsWorkspace />)

    await waitFor(() => expect(asked).toContain('/api/forms/f2'))
    await waitFor(() => expect(asked.some((p) => p.includes('databaseId=d2'))).toBe(true))
    // The first workspace's database was never read, which is what "opened the wrong place" meant.
    expect(asked.some((p) => p.includes('databaseId=d1'))).toBe(false)

    expect(await screen.findByText('fields for f2')).toBeTruthy()
    expect(screen.queryByText('fields for f1')).toBeNull()
  })

  it('does not replace the named form with the first form the list holds', async () => {
    // The database lists a different form, so the default-selection rule would swap in f3.
    d2Rows = [row('f3', 'Other form')]
    visit('?form=f2')
    render(<FormsWorkspace />)

    await waitFor(() => expect(asked.some((p) => p.includes('databaseId=d2'))).toBe(true))
    await new Promise((r) => setTimeout(r, 20))

    expect(screen.queryByText('fields for f3')).toBeNull()
    expect(formPicker().value).not.toBe('f3')
    // And it does not claim the database is empty, which it is not.
    expect(screen.queryByText(/No forms on this database yet/)).toBeNull()
  })

  it('says the form is gone instead of showing an empty database', async () => {
    visit('?form=nope')
    render(<FormsWorkspace />)

    await waitFor(() => expect(asked).toContain('/api/forms/nope'))
    expect(await screen.findByText(/nope/)).toBeTruthy()
    // "No forms on this database yet" is a different fact, and a false one here.
    expect(screen.queryByText(/No forms on this database yet/)).toBeNull()
  })

  it("honours a notice's embed tab", async () => {
    visit('?form=f2&tab=embed')
    render(<FormsWorkspace />)
    expect(await screen.findByText('embed panel for f2')).toBeTruthy()
  })
})
