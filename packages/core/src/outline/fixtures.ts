/**
 * Outline fixtures (spec 18/48 OTL-008).
 *
 * The documents the outline tests read: a PDF outline with seven levels, an EPUB navigation document with a
 * blank label and a broken href, HTML headings that start at level three, an empty document and a malformed one.
 * They live here rather than in a test file so the same shapes can be used by a route test or a story later.
 * The spec named this module `tests.ts`; `fixtures.ts` keeps a file of data from looking like a test.
 */
import type { EpubNavNode, HtmlHeading, PdfOutlineItem } from './build'

/** A four chapter book, with one chapter running deeper than a pane should show. */
export const PDF_ITEMS: PdfOutlineItem[] = [
  {
    title: 'Contents',
    page: 1,
    children: [
      { title: 'Preface', page: 2 },
      {
        title: 'Part one',
        page: 10,
        children: [
          {
            title: 'Chapter one',
            page: 12,
            children: [
              {
                title: 'Section one',
                page: 13,
                children: [
                  {
                    title: 'Subsection',
                    page: 14,
                    children: [
                      {
                        title: 'Detail',
                        page: 15,
                        children: [
                          { title: 'Deeper', page: 16, children: [{ title: 'Deepest', page: 17 }] },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
          { title: 'Chapter two', page: 40 },
        ],
      },
      { title: 'Notes', page: 90 },
    ],
  },
]

/** An EPUB navigation document: one blank label, one href with nothing after the hash. */
export const EPUB_NAV: EpubNavNode[] = [
  { label: 'Cover', href: 'text/cover.xhtml' },
  {
    label: 'Chapter 1',
    href: 'text/ch1.xhtml#start',
    children: [
      { label: '', href: 'text/ch1.xhtml#blank' },
      { label: 'Section 1.1', href: 'text/ch1.xhtml#' },
    ],
  },
  { label: 'Chapter 2', href: 'text/ch2.xhtml' },
]

/** HTML headings that start at level three, which is common in a converted document. */
export const HTML_HEADINGS: HtmlHeading[] = [
  { level: 3, text: 'Introduction', id: 'intro' },
  { level: 4, text: 'Why this matters' },
  { level: 3, text: '  Methods  ' },
  { level: 5, text: 'Participants', id: 'participants' },
]

/** A document with nothing to show. */
export const EMPTY_PDF: PdfOutlineItem[] = []

/** A malformed outline: no titles, a page that is not a page, and a null child list. */
export const MALFORMED_PDF = [
  { title: '   ', page: 1 },
  { title: 'Real heading', page: -4 },
  { title: 'Second', page: Number.NaN },
] as unknown as PdfOutlineItem[]

/** Lines with type sizes, for the guess: two sizes above the body size, and one line in the body. */
export const GUESS_LINES = [
  { text: 'A title', fontSize: 28, page: 1 },
  { text: 'A subtitle', fontSize: 20, page: 1 },
  { text: 'Body text that runs on for a while.', fontSize: 12, page: 1 },
  { text: 'More body text, at the same size.', fontSize: 12, page: 2 },
  { text: 'A second title', fontSize: 28, page: 3 },
]
