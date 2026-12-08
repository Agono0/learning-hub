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
import { apiGet } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { PrintDeckSheet } from '@/components/print/PrintDeckSheet'
import { PrintSheetSwitch } from '@/components/print/PrintSheetSwitch'
// The lazy sheets register no lanes themselves; this module is the route graph that carries
// l11b-print, so the sheets paint words instead of keys (./print-lane-catalogs).
import './print-lane-catalogs'

const PrintPageSheet = lazy(() =>
  import('@/components/print/PrintPageSheet').then((m) => ({ default: m.PrintPageSheet })),
)

export default function Print() {
  const { t } = useAppTranslator()
  const [request, setRequest] = useState<PrintRouteRequest | null>(null)
  const [mayExport, setMayExport] = useState<boolean | null>(null)
  /** True when the address named no document and the sheet was refused for it (#7085). */
  const [needsDocument, setNeedsDocument] = useState(false)

  useEffect(() => {
    setRequest(printRouteRequest(window.location.search))
  }, [])

  /**
   * The capability question, asked before either sheet mounts - the sheet is what assembles the
   * file, so a refusal after it has built one is a refusal that already exported. The workspace is
   * the printed object's own: a pasted URL carries an id, not a console selection.
   *
   * The deck sheet with no `deckId` prints the whole library, which is the unbounded case a
   * capability question exists to stop, and it has no row to ask about - so it is refused rather
   * than granted, and the refusal says to open the sheet from a document (#7085). The page sheet
   * with no `pageId` is its own picker and the switch row is navigation: neither draws paper, so
   * both keep rendering.
   */
  useEffect(() => {
    if (request === null) return
    const named =
      request.kind === 'page'
        ? request.pageId === null
          ? null
          : `pageId=${encodeURIComponent(request.pageId)}`
        : request.deckId === null
          ? null
          : `deckId=${encodeURIComponent(request.deckId)}`
    if (named === null) {
      // #7085: deny the unnamed deck, keep the unnamed page picker. A grant here was this page
      // answering a capability question nobody asked it.
      if (request.kind === 'deck') {
        setNeedsDocument(true)
        setMayExport(false)
        return
      }
      setMayExport(true)
      return
    }
    let live = true
    apiGet<{ allowed?: boolean }>(`/api/print/capability?${named}`)
      .then((answer) => {
        if (live) setMayExport(answer.allowed === true)
      })
      .catch(() => {
        if (live) setMayExport(false)
      })
    return () => {
      live = false
    }
  }, [request])

  if (request === null || mayExport === null) return null
  if (!mayExport) {
    return (
      <p className="p-6 text-sm">
        {t(needsDocument ? 'print.refusal.needsDocument' : 'print.refusal.notAllowed')}
      </p>
    )
  }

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
