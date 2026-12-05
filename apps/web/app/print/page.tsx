'use client'

/**
 * `/print`: the one address that prints both sheets (PRINT-1, spec 10.104 PRK-001, spec 06.95
 * DSG-9500 to DSG-9501).
 *
 * A deck prints as a sheet of card faces and a page prints as one column of its own blocks. Both
 * live here, and the URL says which one it wants: `?deckId=` (or nothing) is the deck sheet,
 * `?pageId=` or `?sheet=page` is the page sheet. The rule is read from
 * `@learning-hub/core/print-route`, so the switch beside the sheet and the specs that prove both
 * sheets print agree with the route instead of parsing the address a second time.
 *
 * The address is only known in the browser: the query string is read in an effect and nothing is
 * drawn until it has been, because a server render cannot see a query string, and guessing one would
 * draw the deck sheet on a page address for as long as the first paint lasts.
 *
 * The page sheet is a separate chunk, loaded on demand. It carries the editor's block renderers and
 * the catalog tail behind them, and a deck print - the reason most people open this route - should
 * not download them: a lazy import keeps them out of this route's first load.
 */
import React, { lazy, Suspense, useEffect, useState } from 'react'
import { printRouteRequest, type PrintRouteRequest } from '@learning-hub/core/print-route'
import { PrintDeckSheet } from '@/components/print/PrintDeckSheet'
import { PrintSheetSwitch } from '@/components/print/PrintSheetSwitch'
// The lazy sheets register no lanes themselves; this module is the route graph that carries
// l11b-print, so the sheets paint words instead of keys (./print-lane-catalogs).
import './print-lane-catalogs'

const PrintPageSheet = lazy(() =>
  import('@/components/print/PrintPageSheet').then((m) => ({ default: m.PrintPageSheet })),
)

export default function Print() {
  const [request, setRequest] = useState<PrintRouteRequest | null>(null)

  useEffect(() => {
    setRequest(printRouteRequest(window.location.search))
  }, [])

  if (request === null) return null

  return (
    <>
      <PrintSheetSwitch request={request} />
      {request.kind === 'page' ? (
        <Suspense fallback={null}>
          <PrintPageSheet />
        </Suspense>
      ) : (
        <PrintDeckSheet request={request} />
      )}
    </>
  )
}
