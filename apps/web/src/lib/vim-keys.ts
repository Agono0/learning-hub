'use client'

/**
 * The optional Vim key layer (KLM-004), the reader of the editor preference `vimMode`.
 *
 * Off by default. When on, j and k move focus through the items on the screen, gg and G jump to the
 * first and last, h and l go back and forward, x ticks the focused row's checkbox, dd presses the
 * screen's delete button (a button that asks the person to confirm first, marked `data-vim-delete`),
 * and `/` opens search. The layer never acts while a text field, a select or an editable region has
 * focus, and never on a key held with Ctrl, Meta or Alt, so typing a note and the platform shortcuts
 * are untouched. The bindings, the chord timing and the rule that a text field switches the layer off
 * are the core's (`keyfirst/vim.ts`); this file only reads the keys and moves focus.
 */
import { activeVimBindings, stepVim, type VimPending } from '@learning-hub/core/keyfirst/vim'
import { EDITOR_PREFS_CHANGED_EVENT, readUserEditorPrefs } from '@/lib/editor-prefs-store'
import { openCommandPalette } from '@/lib/on-demand-dialogs'

const ITEM_SELECTOR =
  'main a[href], main button:not([disabled]), main [role="option"], main [role="treeitem"], main [role="row"][tabindex]'

/** True when typing would land somewhere: the layer must stay out of the way. */
export function isTextFieldTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'
}

function items(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>(ITEM_SELECTOR)].filter(
    (el) => el.offsetParent !== null || el.getClientRects().length > 0,
  )
}

function focusAt(list: HTMLElement[], index: number): void {
  const target = list[Math.max(0, Math.min(index, list.length - 1))]
  if (!target) return
  target.focus({ preventScroll: true })
  target.scrollIntoView?.({ block: 'nearest' })
}

function move(step: 1 | -1): void {
  const list = items()
  const at =
    document.activeElement instanceof HTMLElement ? list.indexOf(document.activeElement) : -1
  focusAt(list, at < 0 ? (step === 1 ? 0 : list.length - 1) : at + step)
}

function toggleFocused(): void {
  const focused = document.activeElement
  if (!(focused instanceof HTMLElement)) return
  const box =
    focused.getAttribute('role') === 'checkbox'
      ? focused
      : focused
          .closest('li, [role="row"], [role="treeitem"], [role="option"]')
          ?.querySelector<HTMLElement>('input[type="checkbox"], [role="checkbox"]')
  box?.click()
}

function pressDelete(): void {
  document.querySelector<HTMLButtonElement>('[data-vim-delete]:not([disabled])')?.click()
}

/** Carries out a command id from the layer; returns false for one this screen has no answer to. */
export function runVimCommand(commandId: string): boolean {
  switch (commandId) {
    case 'list.down':
      move(1)
      return true
    case 'list.up':
      move(-1)
      return true
    case 'list.first':
      focusAt(items(), 0)
      return true
    case 'list.last': {
      const list = items()
      focusAt(list, list.length - 1)
      return true
    }
    case 'nav.back':
      window.history.back()
      return true
    case 'nav.forward':
      window.history.forward()
      return true
    case 'list.toggleSelect':
      toggleFocused()
      return true
    case 'list.deleteSelected':
      pressDelete()
      return true
    case 'search.open':
      openCommandPalette()
      return true
    default:
      return false
  }
}

/** Starts the layer for this page; returns the stop function. The preference is read on every key. */
export function startVimKeys(): () => void {
  if (typeof window === 'undefined') return () => {}
  let pending: VimPending | null = null
  const onKey = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return
    if (event.key.length !== 1) return
    const bindings = activeVimBindings(
      readUserEditorPrefs().vimMode,
      isTextFieldTarget(event.target),
    )
    if (bindings.length === 0) {
      pending = null
      return
    }
    const step = stepVim(pending, event.key, Date.now(), bindings)
    pending = step.pending
    if (!step.consumed) return
    event.preventDefault()
    if (step.binding) runVimCommand(step.binding.commandId)
  }
  const reset = () => {
    pending = null
  }
  document.addEventListener('keydown', onKey)
  window.addEventListener(EDITOR_PREFS_CHANGED_EVENT, reset)
  return () => {
    document.removeEventListener('keydown', onKey)
    window.removeEventListener(EDITOR_PREFS_CHANGED_EVENT, reset)
  }
}
