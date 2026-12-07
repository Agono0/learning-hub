/**
 * A setup check that failed does not open the app (#2995).
 *
 * `FirstRunGate` rendered nothing for a `null` status, and the catch wrote `null`, so a rejected
 * `/api/auth/setup` said "this install has an owner, show the app" about a read that never came
 * back. That is the failed-read defect with the door swinging the other way: not an empty sentence
 * but an open front door. Unknown stays unknown now - the failure is drawn with a retry, and
 * neither the app nor the set-up screen is drawn until the read answers.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'

// The gate only asks in the native app, so the seam is held open for the test.
vi.mock('@/lib/transport', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/transport')>()),
  usesHubWorker: true,
}))

import { FirstRunGate } from '@/components/FirstRunGate'
import { en as ownerAuthEn } from '@learning-hub/core/i18n/catalogs/lanes/l5-owner-auth'

let fail = false
let body: unknown = { ownerInitialized: true }

beforeEach(() => {
  fail = false
  body = { ownerInitialized: true }
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      if (fail) {
        return new Response(JSON.stringify({ error: 'boom' }), {
          status: 500,
          headers: { 'content-type': 'application/json' },
        })
      }
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    }),
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('FirstRunGate setup check', () => {
  it('says the setup check failed instead of letting the app through', async () => {
    fail = true
    render(<FirstRunGate />)
    await screen.findByTestId('localized-load-failure')
    // Neither door opens on an unanswered read: no set-up screen, and so no Continue button.
    expect(screen.queryByRole('button', { name: /^continue$/i })).toBeNull()
  })

  it('lets the app through for an install that has an owner', async () => {
    render(<FirstRunGate />)
    await vi.waitFor(() => expect(screen.queryByTestId('localized-load-failure')).toBeNull())
    expect(screen.queryByRole('button', { name: /^continue$/i })).toBeNull()
  })

  it('draws the set-up screen for an install with no owner', async () => {
    body = { ownerInitialized: false, hasExistingData: false }
    render(<FirstRunGate />)
    await screen.findByText(ownerAuthEn['l5auth.firstRun.title'])
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})
