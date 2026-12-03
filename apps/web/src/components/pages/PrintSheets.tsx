import React, { useMemo } from 'react'
import {
  pageSheetAddress,
  pageSheetCss,
  pageSheetDirection,
  type PageSheetArticle,
  type SheetNumerals,
} from '@learning-hub/core/pages/index'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { PageHeaderLine } from './designer/PageHeaderLine'
import { PageFooterLine } from './designer/PageFooterLine'
import { PagePrintSheet } from './PagePrintSheet'

/** The page tree, so each page's sheets can carry its address (DSG-9500.3, DSG-10103). */
interface PageLink {
  id: string
  parentId: string | null
  title: string
}

export interface Loaded {
  id: string
  title: string
  markdown: string
  /** The page's footer line. Nothing stores one yet, so this is always null today. */
  footer?: string | null
  /** The day stored with the page for its header. Nothing stores one yet. */
  headerDate?: string | null
}

/**
 * The sheets of a printout. The header line (DSG-14202) is the root page's name, once, at the top of
 * the first sheet; sub-page sheets get no header line and a heading only when they have a name. The
 * footer line (DSG-14602) closes the last sheet only. The page's own `Untitled` is never written.
 */
export function PrintSheets({
  pages,
  locale,
  links = [],
  numerals,
  renderBody,
}: {
  pages: Loaded[]
  locale: string
  /** The page tree, so each page's sheets carry its own address at the foot. */
  links?: readonly PageLink[]
  /** Digits for the sheet numbers (DSG-2803.4). Defaults to the interface's own. */
  numerals?: SheetNumerals
  /**
   * Draws a page's body instead of the paginated sheet. PrintView leaves it out so paper gets the
   * planned sheet; tests and the browser spec pass a plain renderer to keep their fixture cheap.
   */
  renderBody?: (page: Loaded) => React.ReactNode
}) {
  const { t } = createTranslator(locale)
  // Each page's own address and direction, and one stylesheet for the whole stack: the numbers run
  // through the document rather than restarting per page (DSG-2803.2, DSG-2804.6).
  const articles = useMemo<PageSheetArticle[]>(
    () =>
      pages.map((p) => ({
        address: pageSheetAddress(links, p.id),
        dir: pageSheetDirection(p.title, p.markdown),
      })),
    [pages, links],
  )
  const sheetCss = useMemo(
    () => pageSheetCss(articles, { pattern: t('l11b.print.page'), numerals: numerals ?? 'latn' }),
    [articles, t, numerals],
  )
  const last = pages.length - 1
  return (
    <>
      <style>{sheetCss}</style>
      <div data-testid="print-sheets">
        {pages.map((p, i) => (
          <article
            key={p.id}
            data-testid="print-sheet"
            className={[
              `lh-psheet lh-psheet--${i}`,
              i === 0 ? '' : 'lh-psheet--next mt-8 print:mt-0 print:break-before-page',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {i === 0 ? (
              <PageHeaderLine title={p.title} date={p.headerDate} locale={locale} surface="print" />
            ) : (
              p.title.trim() !== '' && <h2 className="mb-3 text-base font-semibold">{p.title}</h2>
            )}
            {renderBody ? (
              renderBody(p)
            ) : (
              <PagePrintSheet
                bare
                index={i}
                title=""
                /* #1729 already prints the name: the header line on sheet 1, an h2 on the others. */
                address={articles[i]?.address ?? ''}
                dir={articles[i]?.dir ?? 'ltr'}
                markdown={p.markdown}
              />
            )}
            {i === last && (
              <PageFooterLine footer={pages[0]!.footer ?? null} locale={locale} surface="print" />
            )}
          </article>
        ))}
      </div>
    </>
  )
}
