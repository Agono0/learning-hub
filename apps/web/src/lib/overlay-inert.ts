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
 * opened is still inert after it closes. Two overlays can mark the same sibling - they are siblings
 * in the DOM here, not nested - so each element is reference counted: it is only un-inerted when the
 * last overlay that marked it restores, in whatever order the overlays close.
 */
export interface InertTarget {
  parentElement: InertTarget | null
  children: ArrayLike<InertTarget>
  hasAttribute(name: string): boolean
  setAttribute(name: string, value: string): void
  removeAttribute(name: string): void
}

interface InertRecord {
  /** How many open overlays currently need this element inert. */
  count: number
  /** Whether the element was already inert before the first of them marked it. */
  wasInert: boolean
}

const marked = new Map<InertTarget, InertRecord>()

export function inertBackground(node: InertTarget, body: InertTarget): () => void {
  const touched: InertTarget[] = []
  let current: InertTarget | null = node
  while (current && current !== body) {
    const parent: InertTarget | null = current.parentElement
    if (!parent) break
    for (const sibling of Array.from(parent.children as ArrayLike<InertTarget>)) {
      if (sibling === current) continue
      const existing = marked.get(sibling)
      if (existing) {
        existing.count += 1
      } else {
        const wasInert = sibling.hasAttribute('inert')
        marked.set(sibling, { count: 1, wasInert })
        if (!wasInert) sibling.setAttribute('inert', '')
      }
      touched.push(sibling)
    }
    current = parent
  }
  let restored = false
  return () => {
    if (restored) return
    restored = true
    for (const element of touched) {
      const record = marked.get(element)
      if (!record) continue
      record.count -= 1
      if (record.count > 0) continue
      marked.delete(element)
      if (!record.wasInert) element.removeAttribute('inert')
    }
  }
}

/**
 * Whether an element is inert for a reason other than an open overlay: its own `inert` attribute, or
 * one on an ancestor, that no overlay put there. A focus trap asks this when it opens to decide if
 * its opener can ever be given focus back. The plain `closest('[inert]')` cannot answer it: in
 * development React mounts an effect, unmounts it and mounts it again, and by the second mount the
 * overlay's first mark is still on the background, so the opener looked permanently inert and focus
 * was never returned to it.
 */
export function inertWithoutOverlay(node: InertTarget | null): boolean {
  for (let current = node; current; current = current.parentElement) {
    if (!current.hasAttribute('inert')) continue
    const record = marked.get(current)
    if (!record || record.wasInert) return true
  }
  return false
}
