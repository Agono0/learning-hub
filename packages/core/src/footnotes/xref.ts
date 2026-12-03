/**
 * Cross references inside documents (spec 18/47 FTR-003).
 *
 * Following a reference inside a document is a small navigation, and the thing that makes it usable is the way back:
 * a stack of ten places, a back control that appears only when there is somewhere to go, and a keyboard shortcut so a
 * keyboard reader is not stuck. A link that points at nothing says so with the address it tried, because a jump that
 * does nothing at all reads as a broken app.
 */

export const BACK_STACK_DEPTH = 10

export interface XrefPosition {
  /** Where the reader was: a chapter and an offset, or a PDF page and rectangle. */
  chapterId: string
  offset: number
  page?: number
}

export interface XrefStack {
  entries: XrefPosition[]
}

export function emptyXrefStack(): XrefStack {
  return { entries: [] }
}

/** Pushes where the reader was; the stack holds ten and drops the oldest, which is the depth the entry names. */
export function pushXref(stack: XrefStack, position: XrefPosition): XrefStack {
  const entries = [...stack.entries, position]
  return {
    entries:
      entries.length > BACK_STACK_DEPTH
        ? entries.slice(entries.length - BACK_STACK_DEPTH)
        : entries,
  }
}

/** Back pops one entry. An empty stack returns null and the caller shows no control, rather than a dead button. */
export function popXref(stack: XrefStack): { stack: XrefStack; to: XrefPosition | null } {
  if (stack.entries.length === 0) return { stack, to: null }
  const entries = [...stack.entries]
  const to = entries.pop() ?? null
  return { stack: { entries }, to }
}

export function backVisible(stack: XrefStack): boolean {
  return stack.entries.length > 0
}

export type XrefAction = 'back' | 'follow' | 'none'

/** Alt+Left and Escape go back; Enter follows the focused reference. */
export function xrefKeyAction(key: string, alt = false): XrefAction {
  if (alt && key === 'ArrowLeft') return 'back'
  if (key === 'Escape') return 'back'
  if (key === 'Enter') return 'follow'
  return 'none'
}

export interface InternalTarget {
  kind: 'text' | 'pdf'
  chapterId?: string
  offset?: number
  page?: number
  rect?: { x: number; y: number; width: number; height: number }
}

/**
 * A reference target: a text anchor, or a PDF page and rectangle. A PDF link without a rectangle still goes to the
 * page, which is what a printed cross reference to page 12 means.
 */
export function resolveTarget(
  href: string,
  known: { chapters: readonly string[]; pages: number },
): InternalTarget | null {
  const text = /^#?([^#]+)#(.*)$/.exec(href)
  if (text) {
    const chapter = text[1]!
    if (!known.chapters.includes(chapter)) return null
    return { kind: 'text', chapterId: chapter, offset: 0 }
  }
  const pdf = /^page=(\d+)$/.exec(href)
  if (pdf) {
    const page = Number(pdf[1])
    if (!Number.isInteger(page) || page < 1 || page > known.pages) return null
    return { kind: 'pdf', page }
  }
  return null
}

/** A link that resolves to nothing says which address it tried. */
export function brokenLinkNotice(
  href: string,
  target: InternalTarget | null,
): { key: 'l6.footnotes.brokenLink'; href: string } | null {
  return target === null ? { key: 'l6.footnotes.brokenLink', href } : null
}
