/**
 * The reader's three panes and where focus goes when one closes (spec 18/07 RAX-002).
 *
 * The reader has a contents pane, an annotation pane and the text. Each is a landmark with a name, the
 * order mirrors in a right-to-left document, and every close has one predictable place for focus to land:
 * the button that opened it, the heading that was jumped to, or the text when the pane closed because the
 * window shrank. Pure, so the focus rules are testable without a browser.
 */

export type ReaderPaneId = 'contents' | 'annotations' | 'text'

export interface ReaderPane {
  id: ReaderPaneId
  /** Catalog key for the landmark's name, so it follows the interface language. */
  labelKey: string
  landmark: 'navigation' | 'complementary' | 'main'
}

const PANES: Readonly<Record<ReaderPaneId, ReaderPane>> = {
  contents: { id: 'contents', labelKey: 'l6.reader.pane.contents', landmark: 'navigation' },
  annotations: {
    id: 'annotations',
    labelKey: 'l6.reader.pane.annotations',
    landmark: 'complementary',
  },
  text: { id: 'text', labelKey: 'l6.reader.pane.text', landmark: 'main' },
}

/** The panes in visual order: contents first in English, last in Arabic. */
export function readerPanes(dir: 'ltr' | 'rtl'): ReaderPane[] {
  const order: ReaderPaneId[] =
    dir === 'rtl' ? ['text', 'annotations', 'contents'] : ['contents', 'annotations', 'text']
  return order.map((id) => PANES[id])
}

export type PaneCloseReason = 'toggle' | 'jump' | 'resize'

/**
 * Where focus goes when a pane closes. A jump is not a close: it moves focus to the heading it landed on,
 * which is what a screen reader then reads. A resize is not the reader's decision, so focus goes to the text
 * rather than to a button that may itself have been hidden.
 */
export function focusAfterClose(reason: PaneCloseReason): 'trigger' | 'heading' | 'text' {
  if (reason === 'jump') return 'heading'
  if (reason === 'resize') return 'text'
  return 'trigger'
}

/** The pane that owns a landmark role, for the element that renders it. */
export function paneForLandmark(role: ReaderPane['landmark']): ReaderPane | null {
  return Object.values(PANES).find((pane) => pane.landmark === role) ?? null
}
