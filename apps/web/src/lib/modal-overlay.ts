'use client'

import { useEffect, type RefObject } from 'react'
import { lockOverlayScroll } from './overlay-lifecycle'
import { inertBackground, type InertTarget } from './overlay-inert'

/**
 * The two side effects a modal dialog needs that `FocusTrap` does not do for you.
 *
 * `FocusTrap` keeps the Tab key inside a dialog. It does not stop a screen reader's virtual cursor
 * from walking the page behind it, and it does not take body scroll, so a hand-rolled dialog that
 * renders `<FocusTrap>` and nothing else is half a dialog: keyboard users are contained and
 * screen-reader users are not, and the page underneath still scrolls behind the panel.
 * `useModalOverlay(ref, open)` adds both, through the same two helpers `<Modal>` uses:
 *
 * - `lockOverlayScroll(document)` — the reference-counted body lock, so closing one overlay cannot
 *   unlock another it was opened over.
 * - `inertBackground(node, document.body)` — marks the page behind the dialog inert, walking the
 *   ancestor chain because these dialogs are not portaled. Also reference counted, so nested
 *   overlays unwind in any order.
 *
 * Order matters, and is why this is a hook in the dialog's own component rather than something
 * `FocusTrap` does: child effects run before their parent's, so `FocusTrap` records the opener and
 * places initial focus before this marks the background inert, and on unmount this cleanup runs
 * first, so the opener is focusable again when `FocusTrap` restores focus to it.
 *
 * @param ref The dialog's outermost element: the node whose siblings are the background.
 * @param active Whether the dialog is open. A dialog that returns `null` while closed can pass
 *   `true`; one that stays mounted must pass its open flag so the lock is released on close.
 */
export function useModalOverlay(ref: RefObject<HTMLElement | null>, active: boolean): void {
  useEffect(() => {
    if (!active) return
    const node = ref.current
    if (!node) return
    const doc = node.ownerDocument
    const unlock = lockOverlayScroll(doc)
    const restore = inertBackground(
      node as unknown as InertTarget,
      doc.body as unknown as InertTarget,
    )
    return () => {
      restore()
      unlock()
    }
  }, [ref, active])
}
