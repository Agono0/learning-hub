/**
 * Save-failure harness for the deck options sheet: every write answers 500, so the sheet runs its
 * real save path and its real error state. Built to photograph what a failed save says, because a
 * string test proves the words and only a shot proves the surface.
 *
 * This one deliberately gets no mutation proof, and it is the only entry under `render-preview/` that
 * should be read that way (#3274): a row store here would hold nothing, because every write this
 * fixture answers is a failure by design. Its assertion is the failure path - the notice a person
 * reads - not a row that moved.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { DeckOptionsSheet } from '../src/components/DeckOptionsSheet'

const params = new URLSearchParams(window.location.search)
const state = params.get('state') ?? 'error'

if (state === 'error') {
  // Only the deck options write fails. Reads answer 500 so the sheet's goal row stays quiet instead
  // of rendering a half-filled widget, and the other writes in the sheet succeed so the frame shows
  // one failure, the one this branch is about.
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input.toString()
    const method = (init?.method ?? 'GET').toUpperCase()
    const body = typeof init?.body === 'string' ? init.body : ''
    // The sheet sends its options to the same deck path the pattern editor uses, so the body decides
    // which write is the one under test.
    const fail =
      method === 'GET' ||
      (method === 'PATCH' && /\/api\/decks\/1$/.test(url) && body.includes('options'))
    if (fail) {
      return new Response('{"error":"boom"}', {
        status: 500,
        headers: { 'content-type': 'application/json' },
      })
    }
    return new Response('{"ok":true}', {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  }
}

const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })

function Harness() {
  return (
    <QueryClientProvider client={client}>
      <DeckOptionsSheet
        open
        deckId={1}
        deckName="Arabic verbs"
        options={null}
        onClose={() => {}}
        onSaved={() => {}}
      />
    </QueryClientProvider>
  )
}

createRoot(document.getElementById('root')!).render(<Harness />)

// Press Save once the sheet has painted, then scroll the sheet's own body to the bottom so the
// failure line, which renders under the fields and above the action row, is inside the frame.
let pressed = false
const press = window.setInterval(() => {
  if (pressed) return
  const save = Array.from(document.querySelectorAll('button')).find((b) =>
    /save options/i.test(b.textContent ?? ''),
  )
  if (!save) return
  pressed = true
  window.clearInterval(press)
  save.click()
  window.setTimeout(() => {
    const line = Array.from(document.querySelectorAll('p, div, span')).find((n) =>
      /save the options|request failed/i.test(n.textContent ?? ''),
    )
    if (line) {
      let node: HTMLElement | null = line as HTMLElement
      while (node) {
        if (node.scrollHeight > node.clientHeight + 4) node.scrollTop = node.scrollHeight
        node = node.parentElement
      }
    }
    console.log('[harness] failure line:', line ? 'found' : 'missing')
  }, 900)
}, 200)
