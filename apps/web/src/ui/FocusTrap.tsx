'use client'

import React, { useEffect, useRef, type ReactNode } from 'react'
import { ownFocusTrap } from '../lib/overlay-lifecycle'
export interface FocusTrapProps {
  children?: ReactNode
  active?: boolean
  onEscape?: () => void
  initialFocusRef?: React.RefObject<HTMLElement | null>
  restoreFocus?: boolean
  className?: string
  style?: React.CSSProperties
  as?: React.ElementType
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
}: FocusTrapProps) {
  const ref = useRef<HTMLElement | null>(null)
  const latest = useRef({ onEscape, initialFocusRef, restoreFocus })
  latest.current = { onEscape, initialFocusRef, restoreFocus }
  useEffect(() => {
    const container = ref.current
    if (!active || !container) return
    const doc = container.ownerDocument
    const opener = doc.activeElement instanceof HTMLElement ? doc.activeElement : null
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
    const timer = setTimeout(() => {
      if (owner.isTop()) focusStart()
    }, 16)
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
      if (owner.isTop() && event.target instanceof Node && !container.contains(event.target))
        focusStart()
    }
    doc.addEventListener('keydown', onKey, true)
    doc.addEventListener('focusin', onFocus)
    return () => {
      clearTimeout(timer)
      const wasTop = owner.isTop()
      owner.release()
      doc.removeEventListener('keydown', onKey, true)
      doc.removeEventListener('focusin', onFocus)
      if (
        wasTop &&
        latest.current.restoreFocus &&
        opener?.isConnected &&
        !opener.closest('[inert], [hidden]') &&
        !opener.matches(':disabled')
      )
        opener.focus()
    }
  }, [active])
  return (
    <Component ref={ref} className={className} style={style}>
      {children}
    </Component>
  )
}
