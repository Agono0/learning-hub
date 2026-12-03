'use client'

import React, { useEffect, useRef, type ReactNode } from 'react'
import { ownFocusTrap } from '../lib/overlay-lifecycle'
export interface FocusTrapProps extends React.HTMLAttributes<HTMLElement> {
  children?: ReactNode
  active?: boolean
  onEscape?: () => void
  initialFocusRef?: React.RefObject<HTMLElement | null>
  restoreFocus?: boolean
  as?: React.ElementType
  /**
   * Receives the trap's own element. A dialog whose root *is* the trap passes its ref here, so the
   * same node can carry `role="dialog"` and be handed to `useModalOverlay` for the scroll lock and
   * the inert background, instead of wrapping the dialog in a second element that would re-indent
   * every line of it.
   */
  nodeRef?: React.RefObject<HTMLElement | null>
}
const SELECTOR =
  'a[href], area[href], input:not([type="hidden"]), select, textarea, button, iframe, object, embed, [contenteditable="true"], [tabindex]'
/** Filter the DOM's real sequential focus candidates, not merely anything with a tabIndex attribute. */
function focusable(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(SELECTOR)).filter(
    (element) =>
      element.tabIndex >= 0 &&
      !element.matches(':disabled') &&
      !element.closest('[inert], [hidden], [aria-hidden="true"]') &&
      element.getClientRects().length > 0 &&
      getComputedStyle(element).visibility !== 'hidden',
  )
}
/** Stable nested focus boundary. Callback changes do not replay initial focus while a user edits. */
export function FocusTrap({
  children,
  active = true,
  onEscape,
  initialFocusRef,
  restoreFocus = true,
  className,
  style,
  as: Component = 'div',
  nodeRef,
  ...rest
}: FocusTrapProps) {
  const ref = useRef<HTMLElement | null>(null)
  // The element that had focus when this trap first rendered. A dialog that mounts a field with
  // `autoFocus` has already taken focus by the time effects run (React focuses that field during
  // the commit), so the effect alone cannot see the trigger. Read once, on the first render, before
  // anything in this subtree is committed.
  const renderOpener = useRef<HTMLElement | null>(null)
  if (typeof document !== 'undefined' && renderOpener.current === null) {
    const el = document.activeElement
    if (el instanceof HTMLElement) renderOpener.current = el
  }
  const latest = useRef({ onEscape, initialFocusRef, restoreFocus })
  latest.current = { onEscape, initialFocusRef, restoreFocus }
  useEffect(() => {
    const container = ref.current
    if (!active || !container) return
    const doc = container.ownerDocument
    // The opener is whatever had focus before this dialog, but a dialog that mounts a field with
    // `autoFocus` has already taken focus by the time effects run, and React focuses that field
    // during the commit. Recording the dialog's own input as the opener would mean focus is never
    // returned: on cleanup the input is inside the unmounting subtree and `isConnected` is false.
    const activeEl = doc.activeElement
    const fromEffect =
      activeEl instanceof HTMLElement && !container.contains(activeEl) ? activeEl : null
    const fromRender =
      renderOpener.current && !container.contains(renderOpener.current)
        ? renderOpener.current
        : null
    const opener = fromEffect ?? fromRender
    // Read the opener's inertness now, before the overlay marks the background. Modal's own effect
    // runs after this one (child effects run first) and marks the opener's subtree inert, so a check
    // at cleanup time would always see the overlay's own mark and never restore focus. What matters
    // is whether the opener was already inert when the overlay opened, not what the overlay did.
    const openerWasInert = opener
      ? opener.closest('[inert], [hidden]') !== null || opener.matches(':disabled')
      : false
    const owner = ownFocusTrap(doc)
    const focusStart = () => {
      const initial = latest.current.initialFocusRef?.current
      const candidates = focusable(container)
      if (initial && candidates.includes(initial)) initial.focus()
      else if (candidates[0]) candidates[0].focus()
      else {
        container.tabIndex = -1
        container.focus()
      }
    }
    // Place initial focus only when focus is not already inside the dialog. A rerender that keeps
    // the same trap alive must not pull the caret out of the field the person is typing in.
    const placeInitialFocus = () => {
      if (!owner.isTop()) return
      if (doc.activeElement instanceof Node && container.contains(doc.activeElement)) return
      focusStart()
    }
    const timer = setTimeout(placeInitialFocus, 16)
    const onKey = (event: KeyboardEvent) => {
      if (!owner.isTop()) return
      if (event.key === 'Escape' && latest.current.onEscape) {
        event.preventDefault()
        event.stopImmediatePropagation()
        latest.current.onEscape()
        return
      }
      if (event.key !== 'Tab') return
      const candidates = focusable(container)
      const current = doc.activeElement
      const first = candidates[0],
        last = candidates[candidates.length - 1]
      if (!first || !last) {
        event.preventDefault()
        container.tabIndex = -1
        container.focus()
        return
      }
      if (
        !container.contains(current) ||
        current === container ||
        (event.shiftKey ? current === first : current === last)
      ) {
        event.preventDefault()
        ;(event.shiftKey ? last : first).focus()
      }
    }
    const onFocus = (event: FocusEvent) => {
      if (!owner.isTop()) return
      if (event.target instanceof Node && !container.contains(event.target)) placeInitialFocus()
    }
    doc.addEventListener('keydown', onKey, true)
    doc.addEventListener('focusin', onFocus)
    return () => {
      clearTimeout(timer)
      const wasTop = owner.isTop()
      owner.release()
      doc.removeEventListener('keydown', onKey, true)
      doc.removeEventListener('focusin', onFocus)
      if (wasTop && latest.current.restoreFocus && opener?.isConnected && !openerWasInert)
        opener.focus()
    }
  }, [active])
  // Hand the element to the caller. Child effects run before the parent's, so a parent's
  // `useModalOverlay(nodeRef, open)` sees the node in the same commit that mounted the trap.
  useEffect(() => {
    if (nodeRef) nodeRef.current = ref.current
  }, [nodeRef])
  // The rest of the props (role, aria-modal, aria-labelledby, data-*) land on the trap element
  // itself, so a dialog can make the trap its root. Nothing else changes for callers that pass none.
  return (
    <Component ref={ref} className={className} style={style} {...rest}>
      {children}
    </Component>
  )
}
