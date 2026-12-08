/**
 * Failure-state harness: photographs a route whose load failed.
 *
 * `?state=error` makes every fetch answer 500, so the page runs its real query path and its real
 * error branch. Built to look at the LoadFailure surface the load-failure branch installs, because a
 * unit test proves the words and only a shot proves the shape.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import ConsistencyPage from '../app/consistency/page'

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
setHarnessPathname('/consistency')
createRoot(document.getElementById('root')!).render(
  <LayoutTree>
    <ConsistencyPage />
  </LayoutTree>,
)
