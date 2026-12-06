/**
 * Annotations in the accessibility tree (spec 18/07 RAX-004).
 *
 * A highlight is a coloured box on the page; for a screen reader that box is nothing. So the annotation list
 * is the accessible way in: every entry carries its quote, its note and who wrote it as text, and the margin
 * marker is deliberately not a tab stop, because a page with forty highlights would otherwise become forty
 * stops on the way to the text. The words an action announces are built here, so they can be checked without
 * a browser.
 */

export interface AccessibleAnnotation {
  id: string
  quote: string
  note?: string | null
  author?: string | null
  /** The page or chapter the annotation sits on, when the document has them. */
  page?: number | null
}

export interface AnnotationEntry {
  id: string
  quote: string
  note: string
  author: string
  /** One string for the list item, so a screen reader reads the annotation in a single pass. */
  label: string
}

/** How long a quote is shown in a list before it is cut; the full quote stays in `quote`. */
export const ANNOTATION_LIST_QUOTE_CHARS = 120

function shorten(text: string, limit: number): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= limit) return clean
  return `${clean.slice(0, limit - 1).trimEnd()}…`
}

/** One list entry. A missing note or author is left out rather than announced as "unknown". */
export function annotationEntry(annotation: AccessibleAnnotation): AnnotationEntry {
  const quote = annotation.quote.replace(/\s+/g, ' ').trim()
  const note = (annotation.note ?? '').replace(/\s+/g, ' ').trim()
  const author = (annotation.author ?? '').trim()
  const short = shorten(quote, ANNOTATION_LIST_QUOTE_CHARS)
  // A screen reader pauses at punctuation, so the quote gets a full stop if it has none of its own.
  const spoken = /[.!?؟۔…]$/.test(short) ? short : `${short}.`
  const parts = note === '' ? [spoken] : [spoken, note]
  const label = author === '' ? parts.join(' ') : `${parts.join(' ')}, ${author}`
  return { id: annotation.id, quote, note, author, label }
}

/**
 * The stops a keyboard user meets inside a page: the list entries, never the margin markers. Returned as ids
 * so the list can use a roving tabindex without asking the page about its layout.
 */
export function annotationFocusStops(annotations: readonly AccessibleAnnotation[]): string[] {
  return annotations.map((annotation) => annotation.id)
}

/** True when a margin marker may take focus. It never may: the list is the entry point (rule 3). */
export const MARGIN_MARKERS_ARE_FOCUSABLE = false

/**
 * The catalog key and the variables for the line that greets a list as it opens (rule 5).
 *
 * The parameter is named `n` because that is the name `l6.reader.a11y.count` reads in both
 * catalogs (`{n, plural, ...}`). It used to be called `count`, so the call site handed the message a
 * parameter it does not read and the plural formatter threw "plural {n} needs a finite number, got
 * nothing" - on every page that had annotations, in English as well as Arabic.
 */
export function annotationCountKey(count: number): { key: string; n: number } {
  return { key: 'l6.reader.a11y.count', n: count }
}

/** What deleting an annotation says, undo included, so the action is never a silent disappearance. */
export function annotationDeletedKey(): { key: string; undoKey: string } {
  return { key: 'l6.reader.a11y.deleted', undoKey: 'l6.reader.a11y.undoDelete' }
}

/** The keys an annotation list uses for its actions. */
export const ANNOTATION_ACTION_KEYS = {
  create: 'l6.reader.a11y.create',
  delete: 'l6.reader.a11y.delete',
  editNote: 'l6.reader.a11y.editNote',
} as const

/**
 * The annotations of one page or chapter, in reading order, which is what "read annotations" and the list
 * both show. An annotation without a page sorts last rather than first: it belongs to the document, not to
 * a page the reader is on.
 */
export function annotationsForPage(
  annotations: readonly AccessibleAnnotation[],
  page: number | null,
): AccessibleAnnotation[] {
  if (page === null) return [...annotations]
  return annotations.filter((annotation) => annotation.page === page)
}
