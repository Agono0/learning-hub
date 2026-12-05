/**
 * The dialog contract at mount, not at grep time (spec 16.53 focus management, 16.76 UIC-001).
 *
 * `dialog-focus-trap.test.ts` and `dialog-overlay.test.ts` prove the pattern is present in the
 * source. This proves it works, for three dialogs of different shapes: a small confirm
 * (`DeletePageDialog`), a scrolling reference sheet whose root is the trap itself
 * (`ShortcutHelpOverlayView`), and the first-run gate (`FirstRunScreen`), which is the one dialog
 * that must not close on Escape.
 *
 * Two environment facts shape this file. `FocusTrap` places initial focus on a 16 ms timer, so each
 * test settles before asserting. And happy-dom has no layout, so every element reports an empty
 * client-rect list and the trap's `focusable()` filter would reject every candidate; the stub below
 * gives elements one rect so the trap does its real work rather than falling back to its container.
 */
import React from 'react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { DeletePageDialog } from '@/components/pages/designer/DeletePageDialog'
import { FirstRunScreen } from '@/components/FirstRunGate'
import { ShortcutHelpOverlayView } from '@/components/pages/ShortcutHelpOverlay'
import { WorkspaceRegionDialog } from '@/components/WorkspaceRegionDialog'
import type { HelpOverlay } from '@learning-hub/core/pages/shortcut-help'
import { en as lane_en_l3_settings } from '@learning-hub/core/i18n/catalogs/lanes/l3-settings'
import { en as lane_en_l3_diagnostics } from '@learning-hub/core/i18n/catalogs/lanes/l3-diagnostics'
import { en as lane_en_l3_shell } from '@learning-hub/core/i18n/catalogs/lanes/l3-shell'
import { en as lane_en_l3_designer } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer'
import { en as lane_en_l3_dash } from '@learning-hub/core/i18n/catalogs/lanes/l3-dash'
import { en as lane_en_l3_permission } from '@learning-hub/core/i18n/catalogs/lanes/l3-permission'
import { en as lane_en_l3_notifications } from '@learning-hub/core/i18n/catalogs/lanes/l3-notifications'
import { en as lane_en_l3_rooms } from '@learning-hub/core/i18n/catalogs/lanes/l3-rooms'
import { en as lane_en_l3_pages_ws } from '@learning-hub/core/i18n/catalogs/lanes/l3-pages-ws'
import { en as lane_en_l3_ambient } from '@learning-hub/core/i18n/catalogs/lanes/l3-ambient'
import { en as lane_en_l3_updates } from '@learning-hub/core/i18n/catalogs/lanes/l3-updates'
import { en as lane_en_l3_focus } from '@learning-hub/core/i18n/catalogs/lanes/l3-focus'

const en = {
  ...lane_en_l3_settings,
  ...lane_en_l3_diagnostics,
  ...lane_en_l3_shell,
  ...lane_en_l3_designer,
  ...lane_en_l3_dash,
  ...lane_en_l3_permission,
  ...lane_en_l3_notifications,
  ...lane_en_l3_rooms,
  ...lane_en_l3_pages_ws,
  ...lane_en_l3_ambient,
  ...lane_en_l3_updates,
  ...lane_en_l3_focus,
}

const OVERLAY: HelpOverlay = {
  scopeOrder: ['global'],
  entries: [],
  skipped: [],
  noMatch: null,
}

beforeAll(() => {
  vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue({
    length: 1,
    item: () => null,
  } as unknown as DOMRectList)
})

afterEach(() => {
  cleanup()
  document.body.style.overflow = ''
  document.body.innerHTML = ''
})

/** Let the trap's 16 ms initial-focus timer run inside act. */
async function settle(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 30))
  })
}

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

function expectBackgroundInert(page: HTMLElement, opener: HTMLButtonElement): void {
  // The background is inert at every depth, and the opener is not focusable while the dialog is up.
  expect(page.hasAttribute('inert')).toBe(true)
  expect(opener.hasAttribute('inert')).toBe(true)
  // The page behind the dialog cannot scroll under it.
  expect(document.body.style.overflow).toBe('hidden')
}

function expectFocusInside(dialog: HTMLElement): void {
  expect(dialog.contains(document.activeElement)).toBe(true)
}

function expectRestored(page: HTMLElement, opener: HTMLButtonElement): void {
  expect(page.hasAttribute('inert')).toBe(false)
  expect(opener.hasAttribute('inert')).toBe(false)
  expect(document.body.style.overflow).toBe('')
  expect(document.activeElement).toBe(opener)
}

describe('a converted dialog at mount', () => {
  it('DeletePageDialog: inert background, scroll lock, focus inside, Escape, focus back', async () => {
    const { opener, page } = stage()
    const onCancel = vi.fn()
    const view = render(
      <DeletePageDialog pageName="Alpha" onConfirm={vi.fn()} onCancel={onCancel} />,
    )
    await settle()
    // DeletePageDialog is an alertdialog now that it sits on the shared ConfirmDialog, and the
    // question it asks is its accessible name.
    const dialog = screen.getByRole('alertdialog', { name: /Alpha/ })
    expectBackgroundInert(page, opener)
    expectFocusInside(dialog)
    // Focus starts on Keep, not on Delete: Enter on the way in must not delete the page.
    expect(document.activeElement?.textContent).toBe(en['designer.delete.cancel'])
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onCancel).toHaveBeenCalledTimes(1)
    view.unmount()
    expectRestored(page, opener)
  })

  it('ShortcutHelpOverlayView: the trap is the sheet root and keeps the same contract', async () => {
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
    await settle()
    const dialog = screen.getByRole('dialog')
    expectBackgroundInert(page, opener)
    expectFocusInside(dialog)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
    view.unmount()
    expectRestored(page, opener)
  })

  it('WorkspaceRegionDialog: Escape closes it, so a form is never a keyboard dead end', async () => {
    const { opener, page } = stage()
    const onClose = vi.fn()
    const view = render(<WorkspaceRegionDialog onCreated={vi.fn()} onClose={onClose} />)
    await settle()
    const dialog = screen.getByRole('dialog')
    expectBackgroundInert(page, opener)
    expectFocusInside(dialog)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
    view.unmount()
    expectRestored(page, opener)
  })

  it('FirstRunScreen: inert and locked, but it is the one dialog Escape must not close', async () => {
    const { opener, page } = stage()
    const onDone = vi.fn()
    const view = render(
      <FirstRunScreen
        status={{ hasExistingData: false, preAuthActorId: 'actor-1' }}
        onDone={onDone}
      />,
    )
    await settle()
    const dialog = screen.getByRole('dialog')
    expectBackgroundInert(page, opener)
    expectFocusInside(dialog)
    // Setup cannot be dismissed: the keyboard has no way out of it until the work is done.
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onDone).not.toHaveBeenCalled()
    view.unmount()
    expectRestored(page, opener)
  })
})
