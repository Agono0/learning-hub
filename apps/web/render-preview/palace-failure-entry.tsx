/**
 * Failure-state harness for /palace.
 *
 * `?state=error` makes every fetch answer 500, so the palace list query fails and the page runs its
 * real error branch. Before the fix that branch printed the transport's message; the shot is what
 * shows the difference.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import PalacePage from '../app/palace/page'

const params = new URLSearchParams(window.location.search)
const state = params.get('state') ?? 'error'

if (state === 'error') {
  window.fetch = async () =>
    new Response('{"error":"boom"}', {
      status: 500,
      headers: { 'content-type': 'application/json' },
    })
}

// The route this entry stands in for, so the shell highlights it (#8002).
setHarnessPathname('/palace')
createRoot(document.getElementById('root')!).render(
  <LayoutTree>
    <PalacePage />
  </LayoutTree>,
)
