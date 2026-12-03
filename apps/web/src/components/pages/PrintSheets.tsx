import React from 'react'
import { PageHeaderLine } from './designer/PageHeaderLine'
import { PageFooterLine } from './designer/PageFooterLine'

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
  renderBody,
}: {
  pages: Loaded[]
  locale: string
  /** The page's body. PrintView passes the read-only editor; tests and the browser spec a plain one. */
  renderBody: (page: Loaded) => React.ReactNode
}) {
  const last = pages.length - 1
  return (
    <div data-testid="print-sheets">
      {pages.map((p, i) => (
        <article
          key={p.id}
          data-testid="print-sheet"
          className={i === 0 ? '' : 'mt-8 print:mt-0 print:break-before-page'}
        >
          {i === 0 ? (
            <PageHeaderLine title={p.title} date={p.headerDate} locale={locale} surface="print" />
          ) : (
            p.title.trim() !== '' && <h2 className="mb-3 text-base font-semibold">{p.title}</h2>
          )}
          {renderBody(p)}
          {i === last && (
            <PageFooterLine footer={pages[0]!.footer ?? null} locale={locale} surface="print" />
          )}
        </article>
      ))}
    </div>
  )
}
