/**
 * The dialog contract at mount, not at grep time (spec 16.53 focus management, 16.76 UIC-001).
 *
 * `dialog-focus-trap.test.ts` and `dialog-overlay.test.ts` prove the pattern is present in the
 * source. This proves it works: a converted dialog marks the page behind it inert, takes body
 * scroll, keeps focus inside, closes on Escape, and gives focus back to whatever opened it. Two
 * dialogs, two shapes: `DeletePageDialog` is a small confirm, `ShortcutHelpOverlayView` is a
 * scrolling reference sheet whose root is the trap itself.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { DeletePageDialog } from '@/components/pages/designer/DeletePageDialog'
import { ShortcutHelpOverlayView } from '@/components/pages/ShortcutHelpOverlay'
import type { HelpOverlay } from '@learning-hub/core/pages/shortcut-help'

const OVERLAY: HelpOverlay = {
  scopeOrder: ['global'],
  entries: [],
  skipped: [],
  noMatch: null,
}

afterEach(() => {
  cleanup()
  document.body.style.overflow = ''
  document.body.innerHTML = ''
})

/** A page behind the dialog and the control that opened it, both of which must go inert. */
function stage(): { opener: HTMLButtonElement; page: HTMLElement } {
  const page = document.createElement('main')
  page.textContent = 'the page behind the dialog'
  const opener = document.createElement('button')
  opener.textContent = 'open'
  document.body.append(page, opener)
  opener.focus()
  return { opener, page }
}

function expectOverlayContract(
  page: HTMLElement,
  opener: HTMLButtonElement,
  dialog: HTMLElement,
  onClose: () => void,
): void {
  // The background is inert at every depth, and the opener is not focusable while the dialog is up.
  expect(page.hasAttribute('inert')).toBe(true)
  expect(opener.hasAttribute('inert')).toBe(true)
  // The page behind the dialog cannot scroll under it.
  expect(document.body.style.overflow).toBe('hidden')
  // Focus starts inside the dialog, not on the page.
  expect(dialog.contains(document.activeElement)).toBe(true)
  // Escape closes it.
  fireEvent.keyDown(document, { key: 'Escape' })
  expect(onClose).toHaveBeenCalledTimes(1)
}

function expectRestored(page: HTMLElement, opener: HTMLButtonElement): void {
  expect(page.hasAttribute('inert')).toBe(false)
  expect(opener.hasAttribute('inert')).toBe(false)
  expect(document.body.style.overflow).toBe('')
  expect(document.activeElement).toBe(opener)
}

describe('a converted dialog at mount', () => {
  it('DeletePageDialog: inert background, scroll lock, focus inside, Escape, focus back', () => {
    const { opener, page } = stage()
    const onCancel = vi.fn()
    const view = render(
      <DeletePageDialog pageName="Alpha" onConfirm={vi.fn()} onCancel={onCancel} />,
    )
    const dialog = screen.getByRole('dialog')
    expectOverlayContract(page, opener, dialog, onCancel)
    view.unmount()
    expectRestored(page, opener)
  })

  it('ShortcutHelpOverlayView: the trap is the sheet root and the sheet keeps the same contract', () => {
    const { opener, page } = stage()
    const onClose = vi.fn()
    const view = render(
      <ShortcutHelpOverlayView
        overlay={OVERLAY}
        query=""
        onQueryChange={vi.fn()}
        onClose={onClose}
      />,
    )
    const dialog = screen.getByRole('dialog')
    expectOverlayContract(page, opener, dialog, onClose)
    view.unmount()
    expectRestored(page, opener)
  })
})
