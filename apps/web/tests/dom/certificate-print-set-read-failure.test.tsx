/**
 * A failed design read told the reader the neutral print set was standing in.
 *
 * `printSetFromDesignsRoute` reads `/api/designs` and returns `{print: null, inherited: true}`
 * for anything that is not a complete six-role set — including no answer at all. The page then
 * built the export plan with `printInherited: true`, so a failed read produced the sentence
 * "This theme has no print set of its own, so the neutral print set is used for export."
 *
 * That is a claim about a theme the read never returned. The failure now replaces the export
 * controls entirely, so the neutral-set note cannot be drawn from a read that did not answer.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as failureEn } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { PRINT_INHERIT_NOTE } from '@learning-hub/core/design-tokens/print'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: stub.get, apiSend: stub.send }
})

vi.mock('@/lib/use-id-param', () => ({ useIdParam: () => 1 }))

const certificate = {
  course: { title: 'Biology' },
  issued: {
    code: 'abc123',
    state: 'issued',
    issuedAt: '2026-12-01T10:00:00.000Z',
    reissuedAt: null,
    expiresAt: null,
    snapshot: {},
  },
}

vi.mock('@/lib/curriculum-api', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/curriculum-api')>()
  return {
    ...original,
    curriculumApi: { ...original.curriculumApi, certificate: () => Promise.resolve(certificate) },
  }
})

import { Certificate } from '../../app/courses/certificate/page'

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <Certificate />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  stub.get.mockReset()
  stub.send.mockReset()
  stub.get.mockRejectedValue(new Error('Request failed (500)'))
})
afterEach(cleanup)

describe('the certificate export controls', () => {
  it('says the print set could not be read instead of claiming the neutral set stands in', async () => {
    mount()
    const failure = await screen.findByTestId('localized-load-failure')
    expect(failure.textContent).toContain(failureEn['failure.what.printSet'])
    expect(screen.queryByText(PRINT_INHERIT_NOTE)).toBeNull()
  })
})
