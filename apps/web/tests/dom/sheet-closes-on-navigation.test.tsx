// @vitest-environment happy-dom
/**
 * The phone sheet closes in the render that first sees a new route, not in an effect that watches
 * `pathname`.
 *
 * `#5648` moved the close from an effect into the render, because an effect leaves the old route's
 * sheet on screen for a frame. That is a `setState` during render on a navigation path and nothing
 * exercised it: `app-shell-a11y` mounts the real `MoreSheet` but passes `pathname` once and never
 * re-renders with a different one.
 *
 * The rule lives in `useSheetClosedOnNavigation`, which `PhoneChrome` calls, so this file mounts the
 * hook rather than the shell: the shell is not mountable without the router, the query client and
 * the sync hooks, and a test that mocks all of those would be testing the mocks.
 *
 * The first case does not settle for "closed after the navigation" - an effect that closes would
 * also end closed once `act` flushes it. It records every commit and fails if any commit shows the
 * sheet open under the new route, which is the frame `#5648` removed.
 */
import { act, createElement, useLayoutEffect } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { useSheetClosedOnNavigation } from '@/ui/use-sheet-closed-on-navigation'

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean
}

/** One committed frame of the probe: which route it was rendered for, and whether the sheet was open. */
type Commit = { pathname: string; open: boolean }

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

/**
 * The sheet as the shell mounts it: a trigger that opens it, the sheet itself while open, and a
 * layout effect that records what each commit actually showed.
 */
function SheetProbe({ pathname, commits }: { pathname: string; commits: Commit[] }) {
  const sheet = useSheetClosedOnNavigation(pathname)
  useLayoutEffect(() => {
    commits.push({ pathname, open: sheet.open })
  })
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
  it('is closed by the render that first sees the new route, before any commit shows it open', async () => {
    const commits: Commit[] = []
    await act(async () => root.render(createElement(SheetProbe, { pathname: '/review', commits })))
    const trigger = host.querySelector<HTMLButtonElement>('#open-sheet')
    expect(trigger).not.toBeNull()
    await act(async () => trigger?.click())
    expect(host.querySelector('#sheet-open')).not.toBeNull()

    commits.length = 0
    await act(async () => root.render(createElement(SheetProbe, { pathname: '/search', commits })))

    // The observable end state, and the frame that distinguishes a render-phase close from an
    // effect: a commit for the new route with the sheet still open is the flash #5648 removed.
    expect(host.querySelector('#sheet-open')).toBeNull()
    expect(commits.filter((commit) => commit.pathname === '/search' && commit.open)).toEqual([])
  })

  it('stays open when the route does not change', async () => {
    const commits: Commit[] = []
    await act(async () => root.render(createElement(SheetProbe, { pathname: '/review', commits })))
    await act(async () => host.querySelector<HTMLButtonElement>('#open-sheet')?.click())
    await act(async () => root.render(createElement(SheetProbe, { pathname: '/review', commits })))
    expect(host.querySelector('#sheet-open')).not.toBeNull()
  })
})
