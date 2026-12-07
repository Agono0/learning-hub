// @vitest-environment happy-dom
/**
 * Keyboard and screen-reader access to the app shell: the phone "All sections" sheet, the
 * notification bell's panel, and where focus goes when a row is removed from that panel.
 *
 * The sheet cases mount the real component, because the thing being fixed is wiring that a source
 * scan cannot prove: that Tab stays inside the sheet, that the page behind it is inert to a
 * screen-reader virtual cursor, and that closing puts the keyboard back on the "More" tab. This is
 * the second file in the suite that asks happy-dom for a DOM (see tests/modal-inert-mount.test.ts
 * for the boundary rule): rendering behaviour that cannot be expressed as a pure function lives
 * here, and interaction logic lives in a pure function with a node test.
 */
import { act, createElement, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { MoreSheet, useSheetClosedOnNavigation } from '@/components/AppShell'
import { dismissFocusIndex } from '@/lib/dismiss-focus'

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean
}

const here = dirname(fileURLToPath(import.meta.url))
const WEB = resolve(here, '..')
const src = (rel: string) => readFileSync(join(WEB, rel), 'utf8')

let host: HTMLDivElement
let root: Root

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})

afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
})

/** The sheet as the shell mounts it: a "More" tab that opens it, and the page behind it. */
function Shell() {
  const [open, setOpen] = useState(false)
  return createElement(
    'div',
    null,
    createElement(
      'button',
      {
        id: 'more-tab',
        type: 'button',
        'aria-haspopup': 'dialog',
        'aria-expanded': open,
        'aria-controls': open ? 'more-sheet' : undefined,
        onClick: () => setOpen(true),
      },
      'More',
    ),
    open
      ? createElement(MoreSheet, {
          id: 'more-sheet',
          pathname: '/review',
          onClose: () => setOpen(false),
        })
      : null,
    createElement('div', { id: 'page-behind' }, 'page content'),
  )
}

async function mountShell() {
  await act(async () => root.render(createElement(Shell)))
  // FocusTrap places initial focus on a 16 ms timer, the same as in the app.
  await act(async () => {
    await new Promise((done) => setTimeout(done, 60))
  })
}

const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]')
const moreTab = () => document.getElementById('more-tab') as HTMLButtonElement

async function openSheet() {
  await act(async () => moreTab().click())
  await act(async () => {
    await new Promise((done) => setTimeout(done, 60))
  })
}

describe('phone "All sections" sheet', () => {
  it('is a modal dialog named by its heading', async () => {
    await mountShell()
    await openSheet()
    const sheet = dialog()
    expect(sheet).not.toBeNull()
    expect(sheet!.getAttribute('aria-modal')).toBe('true')
    const labelledBy = sheet!.getAttribute('aria-labelledby')
    expect(labelledBy).toBeTruthy()
    expect(document.getElementById(labelledBy!)?.tagName).toBe('H2')
  })

  it('takes focus when it opens and keeps Tab inside it', async () => {
    await mountShell()
    moreTab().focus()
    await openSheet()

    // Initial focus is inside the dialog, not left on the tab that opened it.
    expect(dialog()!.contains(document.activeElement)).toBe(true)

    // Tab from the last control in the sheet wraps to the first, so the page behind is never
    // reached by keyboard.
    const focusable = Array.from(
      dialog()!.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'),
    )
    const last = focusable[focusable.length - 1]
    const first = focusable[0]
    last.focus()
    await act(async () => {
      document.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }),
      )
    })
    expect(document.activeElement).toBe(first)
    expect(dialog()!.contains(document.activeElement)).toBe(true)
  })

  it('makes the page behind it inert, and live again once it closes', async () => {
    await mountShell()
    await openSheet()
    const behind = document.getElementById('page-behind')!
    expect(behind.hasAttribute('inert')).toBe(true)

    await act(async () => {
      document.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
      )
    })
    expect(dialog()).toBeNull()
    expect(behind.hasAttribute('inert')).toBe(false)
  })

  it('returns focus to the "More" tab on Escape', async () => {
    await mountShell()
    moreTab().focus()
    await openSheet()
    expect(dialog()!.contains(document.activeElement)).toBe(true)

    await act(async () => {
      document.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
      )
    })
    expect(dialog()).toBeNull()
    expect(document.activeElement).toBe(moreTab())
  })

  it('leaves the backdrop out of the tab order and keeps one real close control', async () => {
    await mountShell()
    await openSheet()
    const backdrop = dialog()!.querySelector<HTMLElement>('.sheet-backdrop')
    expect(backdrop).not.toBeNull()
    // Decoration, not a full-screen button labelled "Close" sitting first in the tab order.
    expect(backdrop!.tagName).toBe('DIV')
    expect(backdrop!.getAttribute('aria-hidden')).toBe('true')
    expect(backdrop!.hasAttribute('tabindex')).toBe(false)
  })

  it('closes from the visible close button and restores focus to the opener', async () => {
    await mountShell()
    moreTab().focus()
    await openSheet()
    const close = dialog()!.querySelector<HTMLButtonElement>('button[aria-label="Close"]')
    expect(close).not.toBeNull()
    await act(async () => close!.click())
    expect(dialog()).toBeNull()
    expect(document.activeElement).toBe(moreTab())
  })
})

describe('dismissFocusIndex', () => {
  it('lands on the row that took the pressed row’s place', () => {
    expect(dismissFocusIndex(1, 2)).toBe(1)
    expect(dismissFocusIndex(0, 3)).toBe(0)
  })

  it('falls back to the last remaining row when the pressed row was last', () => {
    expect(dismissFocusIndex(2, 2)).toBe(1)
    expect(dismissFocusIndex(9, 1)).toBe(0)
  })

  it('asks for the opener when no rows are left', () => {
    expect(dismissFocusIndex(0, 0)).toBeNull()
    expect(dismissFocusIndex(3, -1)).toBeNull()
    expect(dismissFocusIndex(0, Number.NaN)).toBeNull()
  })

  it('uses the first row when the pressed index is unknown', () => {
    expect(dismissFocusIndex(-1, 4)).toBe(0)
    expect(dismissFocusIndex(Number.NaN, 4)).toBe(0)
  })

  it('never returns an index outside the new list', () => {
    for (let remaining = 1; remaining <= 5; remaining++) {
      for (let pressed = 0; pressed <= 6; pressed++) {
        const target = dismissFocusIndex(pressed, remaining)
        expect(target).not.toBeNull()
        expect(target!).toBeGreaterThanOrEqual(0)
        expect(target!).toBeLessThan(remaining)
      }
    }
  })
})

describe('shell wiring (source contract)', () => {
  const shell = src('src/components/AppShell.tsx')
  const bell = src('src/components/NotificationBell.tsx')

  it('the phone sheet uses the shared focus trap, scroll lock and background inertness', () => {
    expect(shell).toContain("import { FocusTrap } from '@/ui/FocusTrap'")
    // Scroll lock and background inertness come from the same hook every converted dialog uses,
    // so the shell cannot drift from the rest of the app onto a hand-rolled pair of effects.
    expect(shell).toContain("import { useModalOverlay } from '@/lib/modal-overlay'")
    expect(shell).toContain('useModalOverlay(rootRef, true)')
    expect(shell).not.toContain('lockOverlayScroll(document)')
    expect(shell).not.toContain('inertBackground(')
    expect(shell).toContain('<FocusTrap')
    expect(shell).toContain('onEscape={onClose}')
  })

  it('the sheet is named by a heading and the tab points at it with aria-controls', () => {
    expect(shell).toContain('aria-labelledby={titleId}')
    expect(shell).toContain('<h2 id={titleId}')
    expect(shell).toContain('aria-controls={moreOpen ? moreSheetId : undefined}')
    // Props are formatted one per line when the call grows, so this matches the element and the id
    // it is given rather than one exact line layout; what it guards is that the sheet is the same
    // element the tab's aria-controls names.
    expect(shell).toMatch(/<MoreSheet\s+id=\{moreSheetId\}/)
  })

  it('the backdrop is decoration rather than a focusable full-screen button', () => {
    // The old backdrop was a <button aria-label="Close"> covering the whole viewport, which put an
    // unlabeled close target first in the dialog's tab order.
    expect(shell).not.toMatch(/<button[^>]*className="sheet-backdrop/)
    expect(shell).toMatch(/className="sheet-backdrop/)
  })

  it('the notification panel is named, controlled by its trigger, and Escape returns focus', () => {
    expect(bell).toContain('aria-controls={open ? panelId : undefined}')
    expect(bell).toContain('role="group"')
    expect(bell).toContain("aria-label={t('notifications.title')}")
    expect(bell).toContain("if (e.key !== 'Escape') return")
    expect(bell).toContain('triggerRef.current?.focus()')
  })

  it('dismissing a notification moves focus instead of dropping it to the document', () => {
    expect(bell).toContain('data-notification-dismiss')
    expect(bell).toContain('dismissFocusIndex(index, buttons?.length ?? 0)')
    expect(bell).toContain("import { dismissFocusIndex } from '@/lib/dismiss-focus'")
  })
})

/**
 * The sheet closes in the render that first sees a new route, not in an effect that watches
 * `pathname`. The probe mounts the hook the shell uses, so what is asserted is the sheet's state
 * after the second render rather than a call into a setter; the shell itself is not mountable
 * without the router, the query client and the sync hooks, and a test that mocks all of those would
 * be testing the mocks.
 */
function SheetProbe({ pathname }: { pathname: string }) {
  const sheet = useSheetClosedOnNavigation(pathname)
  return createElement(
    'div',
    null,
    createElement(
      'button',
      { id: 'open-sheet', type: 'button', onClick: () => sheet.setOpen(true) },
      'More',
    ),
    sheet.open ? createElement('div', { id: 'sheet-open' }, 'sheet') : null,
  )
}

describe('the phone sheet and a navigation', () => {
  it('is closed by the render that first sees the new route', async () => {
    await act(async () => root.render(createElement(SheetProbe, { pathname: '/review' })))
    const trigger = host.querySelector<HTMLButtonElement>('#open-sheet')
    expect(trigger).not.toBeNull()
    await act(async () => trigger?.click())
    expect(host.querySelector('#sheet-open')).not.toBeNull()

    await act(async () => root.render(createElement(SheetProbe, { pathname: '/search' })))
    expect(host.querySelector('#sheet-open')).toBeNull()
  })

  it('stays open when the route does not change', async () => {
    await act(async () => root.render(createElement(SheetProbe, { pathname: '/review' })))
    await act(async () => host.querySelector<HTMLButtonElement>('#open-sheet')?.click())
    await act(async () => root.render(createElement(SheetProbe, { pathname: '/review' })))
    expect(host.querySelector('#sheet-open')).not.toBeNull()
  })
})
