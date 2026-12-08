/**
 * Failure-state harness for /tasks/tags.
 *
 * `?state=error` makes every fetch answer 500, so both queries on the page fail and the page runs
 * its real error path. Before the fix it rendered the "No tags yet" empty state under an alert
 * saying the tags could not be loaded; the shot is what shows that.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import TagsPage from '../app/tasks/tags/page'
import { applyHarnessLocale } from './harness-locale'

applyHarnessLocale()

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
setHarnessPathname('/tasks/tags')
createRoot(document.getElementById('root')!).render(
  <LayoutTree>
    <TagsPage />
  </LayoutTree>,
)
