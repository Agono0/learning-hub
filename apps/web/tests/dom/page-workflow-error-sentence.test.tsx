/**
 * A refusal is read through the panel's map, not by gluing its code onto a key prefix (#6097).
 *
 * The routes answer with a machine code, and `readJson` answers a wrong-shaped body with
 * `invalid_body` or `invalid_json`. Those are wire codes, not copy keys: their sentences are
 * `workflow.error.invalid-body` and `workflow.error.invalid-json`, and a code the panel does not
 * know has to fall to the generic line rather than render nothing.
 */
import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'

const DATA = {
  status: { key: 'draft', label: '', labelKey: null, color: 'neutral' },
  statuses: [
    { key: 'draft', label: '', labelKey: null, color: 'neutral' },
    { key: 'approved', label: '', labelKey: null, color: 'emerald' },
  ],
  review: null,
  iAmReviewer: false,
  iAmAuthor: true,
  freshness: { outdated: false, overdueDays: 0, intervalDays: null },
  verified: { state: 'none', until: null },
}

let refusalCode = 'invalid_body'

vi.mock('@/lib/pages-api', () => ({
  pagesRequest: vi.fn(async (_path: string, _ws?: string, method = 'GET') => {
    if (method === 'GET') return DATA
    const { HubApiError } = await import('@/lib/transport')
    throw new HubApiError(400, 'Invalid request body', undefined, refusalCode)
  }),
}))

import { PageWorkflow } from '../../src/components/pages/PageWorkflow'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l2-pages-graph'

const t = (key: string) => (en as Record<string, string>)[key] ?? key

beforeEach(() => {
  refusalCode = 'invalid_body'
  window.localStorage.clear()
})

async function refuseAStatusChange() {
  render(<PageWorkflow workspaceId="ws-1" pageId="page-1" readOnly={false} t={t} locale="en" />)
  const select = await screen.findByLabelText(en['workflow.status.change'])
  fireEvent.change(select, { target: { value: 'approved' } })
}

it('shows the sentence for a body the server could not read, not an empty line', async () => {
  await refuseAStatusChange()

  expect(await screen.findByText(en['workflow.error.invalid-body'])).toBeTruthy()
  expect(screen.queryByText(en['workflow.error.generic'])).toBeNull()
})

it('shows the sentence for a body that was not JSON', async () => {
  refusalCode = 'invalid_json'
  await refuseAStatusChange()

  expect(await screen.findByText(en['workflow.error.invalid-json'])).toBeTruthy()
})

it('still resolves a code the panel knows', async () => {
  refusalCode = 'unknown-status'
  await refuseAStatusChange()

  expect(await screen.findByText(en['workflow.error.unknown-status'])).toBeTruthy()
})

it('falls to the generic line for a code it does not know', async () => {
  refusalCode = 'something_new'
  await refuseAStatusChange()

  expect(await screen.findByText(en['workflow.error.generic'])).toBeTruthy()
})
