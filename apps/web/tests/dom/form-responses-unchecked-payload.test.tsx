/**
 * A responses payload with no `rows` array is a read that did not happen, not an empty inbox (#6775).
 *
 * The panel did `setRows(r.rows)` on whatever the route answered and the render read `rows.length`,
 * so `{}` - an error envelope, a proxy page, a version skew, a 200 with an empty body - threw
 * `Cannot read properties of undefined (reading 'length')` and the frame came out blank. A blank
 * frame is the least alarming failure there is: it reads as "nothing here" rather than "this threw".
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'

/** The payload the responses route answers. `{}` is the case under test. */
let responsesPayload: unknown = {}

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: async (path: string) => {
      if (path.startsWith('/api/forms/f1/responses')) return responsesPayload
      if (path.startsWith('/api/forms/f1')) return { fields: [] }
      return {}
    },
    apiSend: async () => ({}),
  }
})
vi.mock('@/lib/use-app-translator', () => {
  const t = (key: string) => key.split('.').pop() ?? key
  return { useAppTranslator: () => ({ locale: 'en', t, tr: { t } }) }
})
vi.mock('@/lib/databases-api', () => ({ databaseRequest: async () => ({ databases: [] }) }))
vi.mock('@/components/forms/FormAbusePanel', () => ({ FormAbusePanel: () => null }))
/** The failure line is its own component with its own tests; here it is a marker. */
vi.mock('@/ui/LoadFailure', () => ({ LoadFailure: () => <div data-testid="load-failure" /> }))

const { FormResponses } = await import('@/components/forms/FormResponses')

afterEach(cleanup)

describe('a responses payload the panel cannot read', () => {
  it('takes the load-failure branch instead of throwing in the render', async () => {
    responsesPayload = {}
    expect(() => render(<FormResponses formId="f1" properties={[]} />)).not.toThrow()
    await waitFor(() => expect(screen.getByTestId('load-failure')).toBeTruthy())
  })

  it('still renders the rows when the payload is the shape the route promises', async () => {
    responsesPayload = {
      rows: [{ id: 'r1', status: 'new', values: {}, createdAt: '2026-12-01T00:00:00.000Z' }],
      nextCursor: null,
      counts: { complete: 1, partial: 0 },
    }
    render(<FormResponses formId="f1" properties={[]} />)
    await waitFor(() => expect(screen.queryByTestId('load-failure')).toBeNull())
  })
})
