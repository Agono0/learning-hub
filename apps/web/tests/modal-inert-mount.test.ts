// @vitest-environment happy-dom
/**
 * Spec 16.76 UIC-001 gap 4, the wiring: while a dialog is open the page behind it is inert, and it
 * is live again once the dialog closes. Both overlays that carry `aria-modal` are covered: `Modal`
 * and the kit `Sheet` (a bottom sheet on phones, a centered dialog from `md` up).
 *
 * This is the one test in the suite that mounts the component. The other cases call the helper
 * directly, so they stay green if Modal stops calling it or calls it with the wrong root; this one
 * would not. It needs a DOM, which is why it carries its own environment: the project runs vitest
 * with environment 'node' and no DOM library, and this file asks happy-dom for one.
 *
 * Boundary: the default test environment is node, and a DOM is opt-in per file. A file may opt in only when
 * it tests rendering behaviour that cannot be expressed as a pure function (here, inert and aria-hidden on a
 * background element). Interaction logic belongs in a pure function with a node test, not in a new opt-in.
 */
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Modal } from '@/ui/Modal'
import { Sheet } from '@/ui/Sheet'

declare global {
  // eslint-disable-next-line no-var
  var IS_REACT_ACT_ENVIRONMENT: boolean
}

let host: HTMLDivElement
let background: HTMLDivElement
let root: Root

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  host = document.createElement('div')
  background = document.createElement('div')
  background.id = 'page-behind'
  document.body.append(host, background)
  root = createRoot(host)
})

afterEach(() => {
  act(() => root.unmount())
  host.remove()
  background.remove()
})

function renderModal(open: boolean) {
  return act(async () => {
    root.render(
      createElement(
        Modal,
        { open, onClose: () => {}, title: 'Delete this item?' },
        createElement('p', null, 'The item goes away.'),
      ),
    )
  })
}

describe('Modal background inertness', () => {
  it('inerts the page behind it while open and makes it live again on close', async () => {
    await renderModal(true)
    expect(document.querySelector('[role="dialog"]')).not.toBeNull()
    expect(background.hasAttribute('inert')).toBe(true)

    await renderModal(false)
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(background.hasAttribute('inert')).toBe(false)
  })

  it('leaves nothing inert when the modal unmounts while open', async () => {
    await renderModal(true)
    expect(background.hasAttribute('inert')).toBe(true)

    await act(async () => root.unmount())
    expect(background.hasAttribute('inert')).toBe(false)
    // The afterEach unmount of an already unmounted root is a no-op in React 19.
    root = createRoot(host)
  })
})

describe('Sheet background inertness', () => {
  function renderSheet(open: boolean) {
    return act(async () => {
      root.render(
        createElement(
          Sheet,
          { open, onClose: () => {}, title: 'Deck options' },
          createElement('p', null, 'Shuffle, rename, delete.'),
        ),
      )
    })
  }

  it('inerts the page behind an open sheet and makes it live again on close', async () => {
    await renderSheet(true)
    expect(document.querySelector('[role="dialog"]')).not.toBeNull()
    expect(background.hasAttribute('inert')).toBe(true)

    await renderSheet(false)
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(background.hasAttribute('inert')).toBe(false)
  })
})
