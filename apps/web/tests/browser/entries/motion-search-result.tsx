/**
 * /search/result as a real component tree, for the entrance proof in
 * `apps/web/tests/browser/motion-entrances/search-result.mjs`.
 *
 * A shared link always resolves to one of four answers, and the surface only exists for the ones a
 * person reads: `open-page` and `open-block` redirect instead. The fixture is the `gone` answer, so
 * the surface is on screen; the query string is the one the link carries.
 */
import './browser-env'
import React from 'react'
import { Providers } from '../../../src/components/Providers'
import Page from '../../../app/search/result/page'
import { installEntranceProof } from './motion-proof'
import { standInForRoute, stubFetch } from './motion-fixtures'

// The page reads the workspace the reader is in from the same key the pages screen writes.
window.localStorage.setItem('pages-active-workspace', 'ws-1')
standInForRoute({ q: 'attention and memory', kind: 'page', id: 'page-1' })

stubFetch((url, method) => {
  if (method !== 'GET') return undefined
  if (url.pathname === '/api/search/result-link') {
    return {
      ok: true,
      state: 'gone',
      messageKey: 'collab.search.link.gone',
      openPath: null,
      showTitle: false,
      requestAccess: false,
      prefilledQuery: 'attention and memory',
    }
  }
  return undefined
})

installEntranceProof({
  surface: 'search.result',
  page: (
    <Providers>
      <Page />
    </Providers>
  ),
})
