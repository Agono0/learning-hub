/**
 * Found while verifying #1637 and present before it: when the control that opened a dialog is taken
 * out of the page while the dialog is open, focus used to land on <body> at close. It now goes to the
 * nearest ancestor of the opener that is still in the page, then to the main landmark.
 */
import React, { useState } from 'react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { FocusTrap } from '@/ui/FocusTrap'

beforeAll(() => {
  vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue({
    length: 1,
    item: () => null,
  } as unknown as DOMRectList)
})
afterEach(() => {
  cleanup()
  document.body.innerHTML = ''
})
const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 30))
  })

function App({ landmark, auto }: { landmark: boolean; auto: boolean }) {
  const [open, setOpen] = useState(false)
  const [showOpener, setShowOpener] = useState(true)
  const body = (
    <div data-testid="toolbar">
      {showOpener && (
        <button data-testid="opener" onClick={() => setOpen(true)}>
          open
        </button>
      )}
      <button data-testid="sibling">sibling</button>
    </div>
  )
  return (
    <div>
      {landmark ? <main data-testid="main">{body}</main> : body}
      {open && (
        <FocusTrap onEscape={() => setOpen(false)}>
          <input data-testid="field" autoFocus={auto} />
          <button data-testid="remove" onClick={() => setShowOpener(false)}>
            remove
          </button>
        </FocusTrap>
      )}
    </div>
  )
}

async function openThenRemoveOpenerThenEscape(auto: boolean, landmark: boolean) {
  const view = render(<App landmark={landmark} auto={auto} />)
  const opener = view.getByTestId('opener')
  opener.focus()
  fireEvent.click(opener)
  await settle()
  fireEvent.click(view.getByTestId('remove'))
  await settle()
  expect(view.queryByTestId('opener')).toBeNull()
  fireEvent.keyDown(document, { key: 'Escape' })
  await settle()
  return view
}

describe('opener removed while a dialog is open', () => {
  for (const auto of [false, true]) {
    it(`focus goes to the opener's surviving parent, autoFocus=${auto}`, async () => {
      const view = await openThenRemoveOpenerThenEscape(auto, false)
      expect(document.activeElement).toBe(view.getByTestId('toolbar'))
      expect(document.activeElement).not.toBe(document.body)
    })
  }
  it('an ordinary close still returns focus to the opener itself', async () => {
    const view = render(<App landmark={false} auto />)
    const opener = view.getByTestId('opener')
    opener.focus()
    fireEvent.click(opener)
    await settle()
    fireEvent.keyDown(document, { key: 'Escape' })
    await settle()
    expect(document.activeElement).toBe(view.getByTestId('opener'))
  })
  it('the parent made focusable for the moment is put back when focus leaves it', async () => {
    const view = await openThenRemoveOpenerThenEscape(false, false)
    const toolbar = view.getByTestId('toolbar')
    expect(toolbar.getAttribute('tabindex')).toBe('-1')
    view.getByTestId('sibling').focus()
    expect(toolbar.hasAttribute('tabindex')).toBe(false)
  })
  it('with no surviving ancestor, focus goes to the main landmark', async () => {
    const main = document.createElement('main')
    main.setAttribute('data-testid', 'main-landmark')
    const opener = document.createElement('button')
    opener.textContent = 'open'
    document.body.append(main, opener)
    function Dialog() {
      const [open, setOpen] = useState(false)
      return (
        <>
          <button data-testid="go" onClick={() => setOpen(true)}>
            go
          </button>
          {open && (
            <FocusTrap onEscape={() => setOpen(false)}>
              <input data-testid="f" />
              <button data-testid="drop" onClick={() => opener.remove()}>
                drop
              </button>
            </FocusTrap>
          )}
        </>
      )
    }
    const view = render(<Dialog />, {
      container: document.body.appendChild(document.createElement('section')),
    })
    // The opener is a direct child of <body>: its only ancestor is <body>, which is not a target.
    opener.focus()
    const go = view.getByTestId('go')
    // The recorded opener is the body-level button: focus it, then open the dialog.
    opener.focus()
    fireEvent.click(go)
    await settle()
    fireEvent.click(view.getByTestId('drop'))
    await settle()
    fireEvent.keyDown(document, { key: 'Escape' })
    await settle()
    expect(document.activeElement).toBe(main)
  })
})
