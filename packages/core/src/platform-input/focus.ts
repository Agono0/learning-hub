/**
 * @file focus.ts
 * @description Web keyboard and focus rules (spec 25, PLAT-171, PLAT-560).
 *
 * Pure, no I/O. Focus order follows reading order including RTL mirroring; tab never lands on
 * hidden or disabled controls (PLAT-171 rule 1). Browser-reserved shortcuts are never hijacked
 * (rule 2). Modals trap focus and restore it to the invoker on close (rule 3). A visible focus
 * ring is always present (rule 4). Alternative input devices operate all core flows through the
 * same focus system (PLAT-560 rule 1).
 */

export interface FocusableControl {
  id: string
  hidden?: boolean
  disabled?: boolean
  /** Visual order in the layout, left-to-right in LTR. */
  visualIndex: number
}

/**
 * Compute tab order. Reading order means visual order in LTR and mirrored visual order in RTL
 * (PLAT-171 rule 1); hidden and disabled controls drop out entirely.
 */
export function tabOrder(controls: readonly FocusableControl[], rtl: boolean): string[] {
  const visible = controls.filter((c) => c.hidden !== true && c.disabled !== true)
  const sorted = [...visible].sort((a, b) => a.visualIndex - b.visualIndex)
  if (rtl) sorted.reverse()
  return sorted.map((c) => c.id)
}

/** Whether an app shortcut may bind a combo the browser reserves (PLAT-171 rule 2): never. */
export function browserReservedHijackAllowed(): false {
  return false
}

/**
 * Modal focus contract (PLAT-171 rule 3): on open, focus moves into the modal and stays trapped;
 * on close, focus returns to the element that opened it.
 */
export interface ModalFocusPlan {
  trapInside: true
  restoreToInvoker: true
}

export function modalFocusPlan(): ModalFocusPlan {
  return { trapInside: true, restoreToInvoker: true }
}

/** Whether a stylesheet may remove the focus ring without a replacement (PLAT-171 rule 4). */
export function focusRingRemovable(): false {
  return false
}

/**
 * Whether a timing-based interaction may impose a hard timeout switch-control users cannot meet
 * (PLAT-560 rule 2): never.
 */
export function hardTimeoutAllowed(): false {
  return false
}
