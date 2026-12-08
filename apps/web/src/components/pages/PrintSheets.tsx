import React, { useMemo } from 'react'
import { PageHeaderLine } from './designer/PageHeaderLine'
import { PageFooterLine } from './designer/PageFooterLine'
import { bodyOpensWithTitle, headerLineView } from '@learning-hub/core/pages/header-line'
import {
  pageSheetAddress,
  pageSheetCss,
  pageSheetDirection,
  type PageSheetArticle,
  type SheetNumeralsPreference,
} from '@learning-hub/core/pages/index'

import { collectFootnotes } from '@learning-hub/core/blocks/footnotes'
import { splitSegments } from '@learning-hub/core/blocks/index'
import { exportPageNotes, type ExportNote } from '@learning-hub/core/footnotes/export'

import { useAppFormatters } from '@/lib/format'
import { PagePrintSheet } from './PagePrintSheet'
import { useAppTranslator } from '@/lib/use-app-translator'
import './pages-lane-catalogs'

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
  /** The page's footer line, as stored with the page. */
  footer?: string | null
  /** The day stored with the page for its header. */
  headerDate?: string | null
}

/** What a stored page contributes to its sheet: its name, body, footer line and header day. */
export function loadedFromStored(
  id: string,
  d: {
    page: { title: string; footer?: string | null; headerDate?: string | null }
    markdown: string
  },
): Loaded {
  return {
    id,
    title: d.page.title,
    markdown: d.markdown,
    footer: d.page.footer ?? null,
    headerDate: d.page.headerDate ?? null,
  }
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
  /**
   * Overrides the reader's digit preference (DSG-2803.4). Left out, the sheet reads the stored
   * `language.numerals` through the app's one formatter seam, so a caller passes nothing.
   */
  numerals?: SheetNumeralsPreference
  /**
   * Draws a page's body instead of the paginated sheet. PrintView leaves it out so paper gets the
   * planned sheet; tests and the browser spec pass a plain renderer to keep their fixture cheap.
   */
  renderBody?: (page: Loaded) => React.ReactNode
}) {
  const { t } = useAppTranslator(locale)
  // One read of the stored preference, through the seam every other surface formats numbers with.
  const { numerals: storedNumerals } = useAppFormatters()
  const digits = numerals ?? storedNumerals
  // The foot of each sheet carries the page's own notes, once (FTR-007). The list is built from
  // `collectFootnotes`, the editor's footnote model, and not from a FootnoteDocument: `readFootnotes`
  // matches the `[^a]` inside each `[^a]: body` line as a marker too, so a document built that way
  // would carry one extra marker per definition while still producing a correct-looking list.
  const noteNumerals = digits === 'arab' ? 'arab' : 'latn'
  const footNotes = useMemo<{ moveToFoot: boolean; notes: ExportNote[] }[]>(
    () =>
      pages.map((page) => {
        const definitions = splitSegments(page.markdown).filter(
          (segment) => segment.kind === 'footnote',
        ).length
        const entries = collectFootnotes(page.markdown)
        // One segment per definition line, one entry per distinct label with a body: equal counts
        // and no undefined body mean the two scans agree and the segments can be skipped. When they
        // disagree - a reference with no definition, a label defined twice - the definitions stay
        // inline, because a note that prints twice is visible and a note this filter dropped is not.
        const moveToFoot =
          definitions === entries.length && entries.every((entry) => entry.body !== null)
        return {
          moveToFoot,
          notes: moveToFoot ? exportPageNotes(entries, 'end', noteNumerals).notes : [],
        }
      }),
    [pages, noteNumerals],
  )
  // Each page's own address and direction, and one stylesheet for the stack, so the numbers run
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
    () => pageSheetCss(articles, { pattern: t('l11b.print.page'), numerals: digits }),
    [articles, t, digits],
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
              bodyOpensWithTitle(p.markdown, p.title) ? (
                // DSG-2803 rule 5: the body's own heading is the name, so only the day is printed here.
                p.headerDate ? (
                  <header data-page-header data-surface="print" data-name-in-body className="mb-1">
                    <p data-page-header-date className="text-xs text-tertiary">
                      {
                        headerLineView({
                          title: p.title,
                          date: p.headerDate,
                          locale,
                          surface: 'print',
                        }).date
                      }
                    </p>
                  </header>
                ) : null
              ) : (
                <PageHeaderLine
                  title={p.title}
                  date={p.headerDate}
                  locale={locale}
                  surface="print"
                />
              )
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
                address={articles[i]?.address ?? ''}
                dir={articles[i]?.dir ?? 'ltr'}
                markdown={p.markdown}
                skipFootnotes={footNotes[i]?.moveToFoot ?? false}
              />
            )}
            {footNotes[i] && footNotes[i]!.notes.length > 0 && (
              // No heading: the list is the sheet's own notes, and a heading would be a sentence
              // the page did not write. The label is the number the body shows, in the reader's
              // numerals, so the reader finds note 3 by looking for 3.
              <div
                className="lh-psheet-notes mt-4 border-t border-neutral-300 pt-2 text-xs"
                data-testid="print-sheet-notes"
              >
                {footNotes[i]!.notes.map((note) => (
                  <p key={note.label} dir="auto" className="lh-psheet-note mb-1">
                    <sup className="font-semibold">{note.display}</sup>{' '}
                    <span>{note.parts.join(' ')}</span>
                  </p>
                ))}
              </div>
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
