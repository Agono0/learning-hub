/**
 * Background inertness for an open overlay (spec 16.76 UIC-001, gap 4).
 *
 * The visual focus trap keeps the Tab key inside a dialog, but a screen reader's virtual cursor can
 * still walk the page behind it. Marking `document.body`'s children inert is the usual fix, and it
 * does nothing here: this modal is not portaled, so its own ancestor chain runs up through the app
 * root and every body child contains the dialog. Instead this walks from the overlay node up to the
 * body and marks the siblings at each level, which is the background at every depth without moving
 * the dialog in the DOM.
 *
 * The previous state is recorded per element, so a node that was already inert when the overlay
 * opened is still inert after it closes, and a nested overlay's restore never clears the set its
 * parent applied.
 */
export interface InertTarget {
  parentElement: InertTarget | null
  children: ArrayLike<InertTarget>
  hasAttribute(name: string): boolean
  setAttribute(name: string, value: string): void
  removeAttribute(name: string): void
}

export function inertBackground(node: InertTarget, body: InertTarget): () => void {
  const touched: Array<{ element: InertTarget; wasInert: boolean }> = []
  let current: InertTarget | null = node
  while (current && current !== body) {
    const parent: InertTarget | null = current.parentElement
    if (!parent) break
    for (const sibling of Array.from(parent.children as ArrayLike<InertTarget>)) {
      if (sibling === current) continue
      const wasInert = sibling.hasAttribute('inert')
      touched.push({ element: sibling, wasInert })
      if (!wasInert) sibling.setAttribute('inert', '')
    }
    current = parent
  }
  return () => {
    for (const { element, wasInert } of touched) {
      if (!wasInert) element.removeAttribute('inert')
    }
  }
}
