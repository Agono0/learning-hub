/**
 * A read that failed is not a document that is gone, and a failed inbox load is not an empty inbox
 * (#5802).
 *
 * Two states were collapsed into one on each side of the reading surface. The reader set `failed` on
 * any rejection of `/api/reading/<id>`, so a 500 or a dropped connection told the person their
 * document was gone. The inbox caught a failed `GET /api/reading/inbox` and set its own `'empty'`
 * state, so a broken request told them they had saved nothing.
 *
 * These mount the real components against a stubbed transport and assert the two facts stay apart:
 * the not-found copy fires only on a 404, and the empty-queue copy fires only on a read that
 * succeeded. The stub's mode is flipped per case. No browser, no build and no app run: this file has
 * not been executed here.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import * as transport from '@/lib/transport'
import { en as inboxEn } from '@learning-hub/core/i18n/catalogs/lanes/l18-reading-inbox'

interface Stub {
  __mode: { current: 'empty' | 'gone' | 'server' }
}

const stub = transport as unknown as Stub
const emptyTitle = inboxEn['l18.inbox.empty.title']

vi.mock('@/lib/transport', () => {
  class HubApiError extends Error {
    status: number
    constructor(status: number, message: string) {
      super(message)
      this.status = status
    }
  }
  const mode = { current: 'empty' as 'empty' | 'gone' | 'server' }
  const apiGet = async (path: string) => {
    if (path.startsWith('/api/reading/inbox')) {
      if (mode.current === 'server') throw new HubApiError(500, 'boom')
      return {
        items: [],
        counts: { unread: 0, total: 0 },
        state: 'empty',
        continueReading: null,
      }
    }
    if (path.startsWith('/api/reading/')) {
      if (mode.current === 'gone') throw new HubApiError(404, 'not_found')
      if (mode.current === 'server') throw new HubApiError(500, 'boom')
      return { source: { id: 7, title: 'A document', kind: 'pdf', content: '' } }
    }
    return {}
  }
  return { HubApiError, apiGet, apiSend: async () => ({}), __mode: mode }
})

vi.mock('next/navigation', () => ({
  useParams: () => ({ id: '7' }),
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, refresh: () => {} }),
  usePathname: () => '/reading/7',
  useSearchParams: () => new URLSearchParams(''),
}))

import { ReadingInboxPanel } from '@/components/reading/ReadingInboxPanel'
import { ReadingSourceView } from '@/ui/ReadingSourceView'

beforeEach(() => {
  stub.__mode.current = 'empty'
})
afterEach(cleanup)

describe('the reading inbox tells a failed load from an empty queue', () => {
  it('shows the load failure, not "nothing saved", when the read failed', async () => {
    stub.__mode.current = 'server'
    render(<ReadingInboxPanel />)
    expect(await screen.findByTestId('localized-load-failure')).toBeTruthy()
    expect(screen.queryByText(emptyTitle)).toBeNull()
    expect(screen.queryByTestId('inbox-counts')).toBeNull()
  })

  it('shows the empty queue when the read succeeded and nothing is saved', async () => {
    stub.__mode.current = 'empty'
    render(<ReadingInboxPanel />)
    expect(await screen.findByText(emptyTitle)).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})

describe('the reader reserves "not here any more" for an id that does not resolve', () => {
  it('says the document is gone on a 404', async () => {
    stub.__mode.current = 'gone'
    render(<ReadingSourceView />)
    expect(await screen.findByTestId('reader-missing')).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })

  it('reports a failed read without claiming the document is gone on a 500', async () => {
    stub.__mode.current = 'server'
    render(<ReadingSourceView />)
    expect(await screen.findByTestId('localized-load-failure')).toBeTruthy()
    expect(screen.queryByTestId('reader-missing')).toBeNull()
  })
})
