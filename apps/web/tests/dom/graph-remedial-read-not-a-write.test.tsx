/**
 * A failed remedial check is a failed read, not a failed change (#2347).
 *
 * `RemedialCheckPanel` ran its check as a mutation whose `mutationFn` was `apiGet(...)` and whose
 * `onError` called `reportWriteFailure(err, 'failure.what.dependencyChange')`. Asking "is this concept
 * blocked?" and getting no answer told the person their dependency change had failed - a change they
 * never made - and filed it in the write-failure channel. It is a read, so it is a query now, and its
 * failure renders where the answer would have.
 *
 * On the base this test fails on the first assertion: `reportWriteFailure` is called with the
 * dependency-change noun, and no failure is rendered in the panel.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const reportWriteFailure = vi.hoisted(() => vi.fn())

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(async () => {
    throw new Error('503')
  }),
  apiSend: vi.fn(async () => ({ ok: true })),
}))
vi.mock('@/lib/write-failure', () => ({
  reportWriteFailure,
  writeFailureText: () => 'failed',
}))
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({ locale: 'en', dir: 'ltr', t: (key: string) => key }),
}))
vi.mock('@/ui/LoadFailure', () => ({
  LoadFailure: ({ what }: { what: string }) => <div data-testid="load-failure">{what}</div>,
}))

import { RemedialCheckPanel } from '../../app/graph/page'

afterEach(cleanup)

describe('the remedial check', () => {
  it('reports a failed read as a failed read, not as a failed dependency change', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <RemedialCheckPanel targets={['algebra']} />
      </QueryClientProvider>,
    )

    fireEvent.change(screen.getByLabelText('Concept to check'), { target: { value: 'algebra' } })
    fireEvent.click(screen.getByText('Check').closest('button')!)

    expect(await screen.findByTestId('load-failure')).toBeTruthy()
    expect(reportWriteFailure).not.toHaveBeenCalled()
  })
})
