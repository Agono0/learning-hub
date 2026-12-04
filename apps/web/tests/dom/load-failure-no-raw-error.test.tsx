/**
 * RV-8, the raw error text pattern: a non-JSON 5xx makes the transport build its error message from
 * the response body, so a fragment of the server's HTML error page used to print as page text.
 *
 * Each page below is mounted with a transport that rejects with exactly that kind of Error. The
 * table drives the seven routes; for each one the HTML fragment must never be in the document
 * text, and a retry control must be there instead.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const RAW = '<!DOCTYPE html><html><head><title>502 Bad Gateway</title></head><body>nginx'
const fail = () => Promise.reject(new Error(RAW))

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: () => fail(),
    apiSend: () => fail(),
    apiStream: () => fail(),
  }
})
vi.mock('@/motion', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/motion')>()
  return {
    ...actual,
    MotionSurface: ({ children }: { children?: React.ReactNode }) => <section>{children}</section>,
  }
})
;(globalThis as unknown as { React: typeof React }).React = React

import FeynmanPage from '../../app/feynman/page'
import FreeRecallPage from '../../app/free-recall/page'
import InterferencePage from '../../app/interference/page'
import ElaborativePage from '../../app/elaborative-interrogation/page'
import TutorPage from '../../app/tutor/page'
import RetrievalForgettingPage from '../../app/retrieval-forgetting/page'
import OrganizePage from '../../app/inbox/organize/page'

type Drive = () => Promise<void>

const PASSAGE =
  'Photosynthesis converts sunlight into chemical energy inside chloroplasts. The light reactions split water and release oxygen.'

const ROUTES: { route: string; Page: React.ComponentType; drive?: Drive }[] = [
  { route: '/feynman', Page: FeynmanPage, drive: driveFeynman },
  { route: '/free-recall', Page: FreeRecallPage, drive: driveFreeRecall },
  { route: '/interference', Page: InterferencePage },
  {
    route: '/elaborative-interrogation',
    Page: ElaborativePage,
    drive: async () => {
      window.localStorage.setItem(
        'lh.ei.v1',
        JSON.stringify({
          facts: [{ id: 'f1', statement: PASSAGE, keyTerms: [], priorKnowledge: '' }],
          states: [],
        }),
      )
    },
  },
  { route: '/tutor', Page: TutorPage },
  { route: '/retrieval-forgetting', Page: RetrievalForgettingPage },
  { route: '/inbox/organize', Page: OrganizePage },
]

async function driveFeynman() {
  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: 'AI Dialogue' }))
  await user.type(screen.getByPlaceholderText('e.g. Bayesian updating'), 'Entropy')
  await user.type(screen.getByPlaceholderText(/Explain it plainly/), 'Disorder grows.')
  await user.click(screen.getByRole('button', { name: /Start teaching/ }))
}

async function driveFreeRecall() {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText(/Passage to learn/), PASSAGE)
  await user.click(screen.getByRole('button', { name: 'Start studying' }))
  await user.click(screen.getByRole('button', { name: 'Hide it and recall' }))
  await user.type(screen.getByLabelText('Write everything you remember'), 'Sunlight to energy.')
  await user.click(screen.getByRole('button', { name: 'Check my recall' }))
}

beforeEach(() => window.localStorage.clear())
afterEach(cleanup)

describe('a non-JSON 5xx never prints the server page as text', () => {
  it.each(ROUTES)('$route', async ({ Page, drive }) => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    if (drive && Page === ElaborativePage) await drive()
    render(
      <QueryClientProvider client={client}>
        <Page />
      </QueryClientProvider>,
    )
    if (drive && Page !== ElaborativePage) await drive()

    const retry = await screen.findAllByRole('button', { name: /try again|retry/i })
    expect(retry.length).toBeGreaterThan(0)
    await waitFor(() => expect(document.body.textContent).not.toContain('DOCTYPE'))
    const text = document.body.textContent ?? ''
    expect(text).not.toContain('<!DOCTYPE')
    expect(text).not.toContain('Bad Gateway')
    expect(text).not.toContain('nginx')
    fireEvent.click(retry[0]!)
  })
})
