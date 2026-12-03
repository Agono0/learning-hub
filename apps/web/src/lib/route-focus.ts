/**
 * Where focus goes after a client-side route change (spec 16.53 TRF-003 rule 6).
 * The old page is gone, so focus would be left on a link that no longer exists. We move it to the
 * new page heading, unless the person is already doing something that moving would interrupt.
 */

export interface FocusContext {
  /** Tag name of document.activeElement, lower case; '' when nothing is focused. */
  tag: string
  /** The focused element is contenteditable or a text-entry control. */
  editable: boolean
  /** The focused element is inside an open dialog or menu. */
  inOverlay: boolean
}

const TEXT_ENTRY = new Set(['input', 'textarea', 'select'])

/** True when focus should move to the new page heading. */
export function shouldMoveRouteFocus(ctx: FocusContext): boolean {
  if (ctx.inOverlay) return false
  if (ctx.editable || TEXT_ENTRY.has(ctx.tag)) return false
  return true
}

export function focusContextOf(doc: Document): FocusContext {
  const el = doc.activeElement as HTMLElement | null
  if (!el || el === doc.body) return { tag: '', editable: false, inOverlay: false }
  return {
    tag: el.tagName.toLowerCase(),
    editable: el.isContentEditable,
    inOverlay: el.closest('[role="dialog"],[role="menu"],[aria-modal="true"]') !== null,
  }
}

/** The page's own first h1 inside main, or main itself when the page has none. */
export function pageHeading(doc: Document): HTMLElement | null {
  const main = doc.getElementById('main-content')
  if (!main) return null
  return main.querySelector<HTMLElement>('h1') ?? main
}

/** Move focus to the page heading. Returns the element focused, or null when nothing was moved. */
export function focusPageHeading(doc: Document): HTMLElement | null {
  if (!shouldMoveRouteFocus(focusContextOf(doc))) return null
  const target = pageHeading(doc)
  if (!target) return null
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
  target.focus({ preventScroll: false })
  return target
}

/** The first visible navigation landmark outside main, for the "Skip to navigation" link. */
export function firstVisibleNavigation(doc: Document): HTMLElement | null {
  const main = doc.getElementById('main-content')
  for (const nav of Array.from(doc.querySelectorAll<HTMLElement>('nav'))) {
    if (main?.contains(nav)) continue
    if (nav.getClientRects().length === 0) continue
    return nav
  }
  return null
}

/** Focus the first link or button in the visible navigation. */
export function focusNavigation(doc: Document): HTMLElement | null {
  const nav = firstVisibleNavigation(doc)
  const target = nav?.querySelector<HTMLElement>('a[href],button:not([disabled])') ?? null
  target?.focus()
  return target
}
