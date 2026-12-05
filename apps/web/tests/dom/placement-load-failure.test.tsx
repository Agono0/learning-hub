/**
 * A placement check that could not load offers a retry.
 *
 * The three-way message was honest about what failed and gave the reader nothing to do
 * about it: the only way back was a reload of the whole page. This renders the component
 * with a transport that always refuses and checks that a retry control is rendered, and
 * that the refusal still says what failed.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: vi.fn(async () => {
      throw new Error('the placement route is unreachable')
    }),
  }
})

import { PlacementCheck } from '@/components/PlacementCheck'

describe('placement load failure', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('says the load failed and offers a retry', async () => {
    render(<PlacementCheck courseId={1} t={(key: string) => key} />)

    const retry = await waitFor(() =>
      screen.getByRole('button', { name: 's4.el.shared.loadFailure.tryAgain' }),
    )
    expect(retry).toBeTruthy()
    expect(screen.getByText('placementCheck.loadFailed')).toBeTruthy()
  })
})
