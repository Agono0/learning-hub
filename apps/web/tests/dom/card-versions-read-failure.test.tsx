/**
 * A card's version history that failed to read is not a card that was never edited (#2854).
 *
 * `CardVersions` caught every rejection and wrote `[]`, the same value a successful read with no
 * versions leaves, so the panel said "No earlier versions yet. This card has not been edited." on
 * a request that never came back - a statement about the card's history that nobody established.
 * The guard keeps the two apart: the failure is drawn as a failure with a retry, and the empty
 * sentence is kept for a read that answered.
 *
 * The read goes through the real transport, so the fetch stub below answers it by path.
 */
import React from 'react'
import { en as designerSettings } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

vi.mock('@/motion/MotionSurface', () => ({
  MotionSurface: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))

import { CardVersions } from '@/components/cards/CardVersions'

const EMPTY_SENTENCE = 'No earlier versions yet'
let fail = false
let body: unknown = { cap: 20, versions: [] }

beforeEach(() => {
  fail = false
  body = { cap: 20, versions: [] }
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

function open() {
  render(<CardVersions cardId={1} onRestored={() => {}} />)
  fireEvent.click(screen.getByRole('button', { name: /history/i }))
}

describe('CardVersions', () => {
  it('says the read failed instead of saying the card has no earlier versions', async () => {
    fail = true
    open()
    await screen.findByTestId('localized-load-failure')
    expect(screen.queryByText(new RegExp(EMPTY_SENTENCE))).toBeNull()
    expect(
      screen.getByRole('button', { name: new RegExp(designerSettings['dash.common.tryAgainLower']!, 'i') }),
    ).toBeTruthy()
  })

  it('keeps the empty sentence for a read that answered with nothing', async () => {
    open()
    await screen.findByText(new RegExp(EMPTY_SENTENCE))
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })

  it('draws the versions a successful read returned', async () => {
    body = {
      cap: 20,
      versions: [
        {
          id: 7,
          author: null,
          content: { basic: { front: 'Earlier wording' } },
          format: 'basic',
          source: 'edit',
          createdAt: '2026-12-01T10:00:00.000Z',
        },
      ],
    }
    open()
    await screen.findByText('Earlier wording')
    expect(screen.queryByText(new RegExp(EMPTY_SENTENCE))).toBeNull()
  })
})
