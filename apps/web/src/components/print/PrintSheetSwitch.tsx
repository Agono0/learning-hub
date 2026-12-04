'use client'

/**
 * The two sheets, one tap apart, at the top of `/print` (PRINT-1).
 *
 * Before this, a page's paper was only reachable from the page canvas and a deck's only from the deck
 * browser, so the one route that prints was one of the two sheets. The switch names both and links to
 * the href `@learning-hub/core/print-route` builds, which is the same href the route parses: the
 * current sheet is marked `aria-current`, and neither link carries the other sheet's parameters.
 *
 * It prints nothing. The screen's controls are not paper (PRK-001 rule 1, DSG-9500 rule 1), so the
 * whole row is `print:hidden` and the sheet below it is the only thing the printer sees.
 */
import React from 'react'
import {
  PRINT_SHEET_KINDS,
  printSheetHref,
  type PrintRouteRequest,
  type PrintSheetKind,
} from '@learning-hub/core/print-route'
import { isShellFreeRoute } from '@learning-hub/core/print-route/shell'
import { useAppTranslator } from '@/lib/use-app-translator'

/**
 * The label each sheet already has, in both languages: the deck sheet's own heading and the page
 * sheet's. Naming them here rather than adding a third pair of strings keeps one word for one thing -
 * the switch says what the sheet below it calls itself.
 */
const LABEL_KEY: Record<PrintSheetKind, string> = {
  deck: 'l11b.print.menu',
  page: 'vault.print.title',
}

const link =
  'inline-flex min-h-11 items-center rounded-lg border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-600'
const linkOn = 'border-neutral-900 font-semibold dark:border-neutral-100'

/**
 * The way out of a sheet that has no app frame: the page the reader came from when it is one of this
 * app's own, otherwise the home page. Read in an effect because a server render has no referrer.
 */
function useBackHref(): string {
  const [href, setHref] = React.useState('/')
  React.useEffect(() => {
    try {
      const from = new URL(document.referrer)
      if (from.origin === window.location.origin && !isShellFreeRoute(from.pathname)) {
        setHref(`${from.pathname}${from.search}`)
      }
    } catch {
      // No referrer, or one that is not a URL: the home page is the exit.
    }
  }, [])
  return href
}

export function PrintSheetSwitch({ request }: { request: PrintRouteRequest }) {
  const { t } = useAppTranslator()
  const backHref = useBackHref()
  return (
    <div
      className="mx-auto flex max-w-[240mm] flex-wrap items-center gap-2 px-4 pt-4 print:hidden"
      data-testid="print-sheet-switch"
    >
      <a href={backHref} className={link} data-testid="print-back">
        {t('l11b.print.back')}
      </a>
      {PRINT_SHEET_KINDS.map((kind) => {
        const current = request.kind === kind
        return (
          <a
            key={kind}
            href={printSheetHref(kind, request)}
            aria-current={current ? 'page' : undefined}
            className={`${link} ${current ? linkOn : ''}`}
            data-print-sheet-kind={kind}
          >
            {t(LABEL_KEY[kind])}
          </a>
        )
      })}
    </div>
  )
}
