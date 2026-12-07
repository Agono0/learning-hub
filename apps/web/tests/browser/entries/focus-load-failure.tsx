/**
 * The focus surface's site block list, with its read failing.
 *
 * One question: when the block list cannot be read, does the focus card say what did not load in
 * the reader's language, or does it paint the catalog key it could not resolve? The panel imports
 * `./focus-lane-catalogs` (the focus manifest's lanes) and renders `<LoadFailure>`, whose sentence
 * comes from `lib/load-failure` - a helper, so nothing in this surface names the key itself.
 */
import React from 'react'
import { SiteBlockList } from '../../../src/components/focus/SiteBlockList'
import { frameJson, frameLocale, frameMount, frameRequests, frameUrl } from './frame-mount'

const requests = frameRequests()

window.fetch = (async (input: RequestInfo | URL) => {
  const url = frameUrl(input)
  requests.push(url)
  if (url.includes('/api/focus/blocklist')) {
    return frameJson({ ok: false, error: 'blocklist read failed' }, 500)
  }
  return frameJson({ ok: true })
}) as typeof window.fetch

frameLocale()

frameMount(
  <div className="mx-auto w-full max-w-md px-4 py-6">
    <SiteBlockList />
  </div>,
)
