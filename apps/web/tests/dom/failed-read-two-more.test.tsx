/**
 * Two more places where a read that threw was drawn as an answer (issue #2854).
 *
 * The literature note bar said the source had no note, which offered to create a second one, and it
 * left the review button dead when the deck list could not be read. The install sheet said the
 * learner had no decks, so the copy would start empty. Each now says the read failed.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(''),
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, prefetch: () => {} }),
  usePathname: () => '/',
}))

import { LiteratureNoteBar } from '@/components/reading/LiteratureNoteBar'
import { NeedsMapping } from '@/components/template-runtime/NeedsMapping'

let fails: (path: string) => boolean = () => false

beforeEach(() => {
  fails = () => false
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const path = String(input).split('?')[0]!
      if (fails(path)) {
        return new Response(JSON.stringify({ error: 'boom' }), {
          status: 500,
          headers: { 'content-type': 'application/json' },
        })
      }
      if (path === '/api/decks') return new Response(JSON.stringify({ decks: [] }), { status: 200 })
      return new Response(JSON.stringify({ note: null }), { status: 200 })
    }),
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const t = (key: string) => key

describe('the literature note bar', () => {
  it('says the note could not be read instead of offering to create it', async () => {
    fails = (p) => p.startsWith('/api/reading/')
    render(<LiteratureNoteBar sourceId={7} />)
    expect(within(await screen.findByRole('alert')).getByRole('button')).toBeTruthy()
    expect(screen.queryByText('l18.inbox.note.create')).toBeNull()
  })
})

describe('the install sheet mapping field', () => {
  const content = [{ kind: 'deck' as const, ref: 'spanish' }]

  it('says the decks could not be read instead of saying the learner has none', () => {
    render(
      <NeedsMapping
        content={content}
        decks={[]}
        decksError={new Error('Failed to fetch')}
        onRetryDecks={() => {}}
        mapping={{}}
        onChange={() => {}}
        t={t}
      />,
    )
    expect(screen.getByTestId('localized-load-failure')).toBeTruthy()
    expect(screen.queryByText('l11d.map.noDecks')).toBeNull()
  })

  it('still says the learner has no decks when the read answered with none', () => {
    render(
      <NeedsMapping
        content={content}
        decks={[]}
        mapping={{}}
        onChange={() => {}}
        t={t}
      />,
    )
    expect(screen.getByText('l11d.map.noDecks')).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})
