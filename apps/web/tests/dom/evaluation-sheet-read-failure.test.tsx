/**
 * The evaluation sheet opened as a blank day when the day's own read failed.
 *
 * The form seeds itself from `/api/tasks-metrics?from=<day>&to=<day>`. When that read failed the
 * seed found nothing, so the sheet drew an empty day over a row that already existed: impact and
 * energy unselected, reflection empty. Anything the reader then wrote went out with `impact: null`
 * and `energy: null`, replacing what the day had recorded.
 *
 * A failed read now gives way to the shared failure notice with its retry, and the form is not
 * offered until the day has actually been read.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createAppTranslator } from '@/lib/app-translator'

const transport = vi.hoisted(() => ({
  apiGet: vi.fn(),
  apiSend: vi.fn(async () => ({ ok: true })),
}))

vi.mock('@/lib/transport', () => transport)

import { EvaluationSheet } from '@/components/tasks/EvaluationSheet'

const t = createAppTranslator('en', 'latn')

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <EvaluationSheet day="2026-12-07" />
    </QueryClientProvider>,
  )
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('the day evaluation', () => {
  it('says the day could not be read instead of offering an empty form over it', async () => {
    transport.apiGet.mockRejectedValue(new Error('Request failed (500)'))
    mount()

    const failure = await screen.findByTestId('localized-load-failure')
    expect(failure.textContent).toContain(t.t('failure.what.dayEvaluation'))
    expect(screen.queryByRole('button', { name: /Save evaluation/ })).toBeNull()
  })
})
