/** Per-document ownership lets nested overlays unwind without unlocking an outer dialog. */
const scrollLocks = new WeakMap<Document, { count: number; original: string }>()
const traps = new WeakMap<Document, symbol[]>()

/** Acquire body scroll ownership; the idempotent release restores the original inline value last. */
export function lockOverlayScroll(doc: Document): () => void {
  let state = scrollLocks.get(doc)
  if (!state) {
    state = { count: 0, original: doc.body.style.overflow }
    scrollLocks.set(doc, state)
  }
  state.count++
  doc.body.style.overflow = 'hidden'
  let released = false
  return () => {
    if (released) return
    released = true
    if (--state.count === 0) {
      doc.body.style.overflow = state.original
      scrollLocks.delete(doc)
    }
  }
}
/** Only the most recently activated trap handles Escape/Tab and focus containment. */
export function ownFocusTrap(doc: Document): { isTop: () => boolean; release: () => void } {
  const stack = traps.get(doc) ?? []
  traps.set(doc, stack)
  const token = Symbol('focus-boundary')
  stack.push(token)
  return {
    isTop: () => stack[stack.length - 1] === token,
    release: () => {
      const index = stack.indexOf(token)
      if (index >= 0) stack.splice(index, 1)
      if (!stack.length) traps.delete(doc)
    },
  }
}
