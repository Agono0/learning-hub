/**
 * /bookmarks as a real component tree, for the entrance proof in
 * `apps/web/tests/browser/motion-entrances/bookmarks.mjs`.
 *
 * The route needs a served app; this does not. It renders the page component inside the app's own
 * providers, with the app's compiled stylesheet, and answers the four GETs the page makes with a
 * fixed shelf: two ungrouped bookmarks and one group. The copy, the layout and the colours are the
 * app's; the reader is not.
 */
import './browser-env'
import React from 'react'
import { Providers } from '../../../src/components/Providers'
import Page from '../../../app/bookmarks/page'
import { installEntranceProof } from './motion-proof'
import { stubFetch } from './motion-fixtures'

const at = '2026-12-06T08:00:00.000Z'

const bookmark = (over: Record<string, unknown>) => ({
  id: 'bm-1',
  kind: 'page',
  target: 'page-1',
  title: 'Attention and memory',
  groupId: null,
  orderIndex: 'a0',
  broken: false,
  createdAt: at,
  ...over,
})

const shelf = {
  ungrouped: [
    bookmark({}),
    bookmark({
      id: 'bm-2',
      kind: 'external',
      target: 'https://example.org/attention',
      title: 'Divided attention, revisited',
      orderIndex: 'a1',
    }),
  ],
  groups: [
    {
      id: 'grp-1',
      name: 'Cognitive psychology',
      orderIndex: 'a0',
      bookmarks: [
        bookmark({
          id: 'bm-3',
          kind: 'tag',
          target: 'neuroscience',
          title: 'neuroscience',
          groupId: 'grp-1',
          orderIndex: 'a0',
        }),
      ],
    },
  ],
}

stubFetch((url, method) => {
  if (method !== 'GET') return undefined
  if (url.pathname === '/api/tags') return { tags: [{ id: 't1', name: 'neuroscience', color: null }] }
  if (url.pathname === '/api/workspaces') {
    return { workspaces: [{ id: 'ws-1', name: 'My notes', deletedAt: null }] }
  }
  if (url.pathname === '/api/bookmarks') return shelf
  if (url.pathname === '/api/pages') return { pages: [{ id: 'page-1', title: 'Attention and memory' }] }
  return undefined
})

installEntranceProof({
  surface: 'bookmarks.page',
  page: (
    <Providers>
      <Page />
    </Providers>
  ),
})
