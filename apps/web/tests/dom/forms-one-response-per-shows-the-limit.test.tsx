/**
 * ORP-001, the display half: the panel shows the limit the server enforces.
 *
 * The panel used to read `settings.oneResponsePer`, but the limit is a column on the form row, and
 * the PATCH never wrote the setting, so after a save the select fell back to `off` while the submit
 * route refused the second response. A control that reads `off` while the server enforces `account`
 * is the same lie as a control wired to nothing.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

let rowOneResponsePer: string | null = 'account'
/** The stale setting the panel used to read; it must not decide what the select shows. */
let staleSetting: string | undefined = undefined

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: async (path: string) => {
      if (path === '/api/workspaces') return { workspaces: [{ id: 'w1', name: 'Home' }] }
      if (path.startsWith('/api/forms?')) {
        return {
          forms: [
            {
              id: 'f1',
              title: 'Intake survey',
              state: 'published',
              ownerId: 'o',
              publicId: 'pub1',
              opensAt: null,
              opensAtTz: null,
              settings: staleSetting ? { oneResponsePer: staleSetting } : {},
              timeLimitMinutes: null,
              oneResponsePer: rowOneResponsePer,
              pageName: 'Course',
              responseCount: 0,
            },
          ],
          total: 1,
          shown: 1,
          query: '',
        }
      }
      if (path.startsWith('/api/forms/')) return { fields: [], responses: 0 }
      return {}
    },
    apiSend: async () => ({}),
  }
})
/** The lane catalog loads asynchronously in the app; the test only needs keys to render. */
vi.mock('@/lib/use-app-translator', () => {
  const t = (key: string) => key.split('.').pop() ?? key
  return { useAppTranslator: () => ({ locale: 'en', t, tr: { t } }) }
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
vi.mock('@/components/forms/FormEmbedPanel', () => ({ FormEmbedPanel: () => null }))
vi.mock('@/components/forms/FormVersions', () => ({ FormVersions: () => null }))

import { FormsWorkspace } from '@/components/forms/FormsWorkspace'

/** The select that carries the three limit strengths, found by its options rather than its label. */
function limitSelect(): HTMLSelectElement {
  const found = [...document.querySelectorAll('select')].find((s) =>
    [...s.options].some((o) => o.value === 'account'),
  )
  if (!found) throw new Error('no select with an "account" option on the page')
  return found as HTMLSelectElement
}

async function openTheForm() {
  render(<FormsWorkspace />)
  fireEvent.click(await screen.findByRole('button', { name: /Intake survey/ }))
  // The limit lives on the Settings tab beside the other owner settings.
  const tab = await waitFor(() => {
    const el = [...document.querySelectorAll('button,[role="tab"]')].find(
      (c) => c.textContent?.trim().toLowerCase() === 'settings',
    )
    if (!el) throw new Error('the open form has no settings tab yet')
    return el
  })
  fireEvent.click(tab)
  await waitFor(
    () => {
      const opts = [...document.querySelectorAll('select')].map((s) =>
        [...s.options].map((o) => o.value).join('/'),
      )
      if (!opts.some((o) => o.includes('account'))) {
        throw new Error('selects now: ' + JSON.stringify(opts))
      }
    },
    { timeout: 3000 },
  )
}

afterEach(() => {
  cleanup()
  rowOneResponsePer = 'account'
  staleSetting = undefined
})

describe('the panel shows the limit the form stores', () => {
  it('shows the column the server enforces', async () => {
    rowOneResponsePer = 'account'
    await openTheForm()
    await waitFor(() => expect(limitSelect().value).toBe('account'))
  })

  it('does not show a stale setting over the column', async () => {
    rowOneResponsePer = 'off'
    staleSetting = 'email'
    await openTheForm()
    await waitFor(() => expect(limitSelect().value).toBe('off'))
  })
})
