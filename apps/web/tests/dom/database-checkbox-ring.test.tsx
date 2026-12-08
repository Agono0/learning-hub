/**
 * DatabaseCheckbox: a shift-click on the ring around the box has to reach the input's `onClick` as a
 * shift-click.
 *
 * The ring is the `<label>` padding that makes the 20px box a 24px target (44px on a coarse
 * pointer), and shift-click is how a range is selected on the databases surfaces. A browser
 * forwards a click on the label to the input; whether the forwarded click keeps `shiftKey` is what
 * #3961 asks about, and the box forwards the click itself so the answer does not have to be "it
 * depends". These cases pin the mechanism: the label's own default is prevented, so no browser
 * forwarding doubles it, and the click the input's handler sees carries the keys.
 *
 * What these cases cannot settle, and what #3961 keeps open: that Firefox and Safari behave the same
 * way on a real pointer. This is a DOM emulator, so the count of forwarded clicks it produces is not
 * evidence about either browser - only the handler's own behaviour is.
 */
import React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { DatabaseCheckbox } from '../../src/components/databases/DatabaseCheckbox'

describe('DatabaseCheckbox ring', () => {
  it('a shift-click on the ring reaches the input as a shift-click, and the label does not forward it twice', () => {
    const onClick = vi.fn()
    render(
      <DatabaseCheckbox
        aria-label="select row 1"
        checked={false}
        onChange={() => {}}
        onClick={onClick}
      />,
    )
    const input = screen.getByLabelText('select row 1')
    const ring = input.closest('label')
    expect(ring).not.toBeNull()

    const click = new MouseEvent('click', { bubbles: true, cancelable: true, shiftKey: true })
    ring!.dispatchEvent(click)

    // The default is what would ask the browser to forward the click again, without the keys.
    expect(click.defaultPrevented).toBe(true)
    expect(onClick).toHaveBeenCalled()
    expect(onClick.mock.calls[0]![0].shiftKey).toBe(true)
  })

  it('a click on the box itself is left to the browser and arrives once', () => {
    const onClick = vi.fn()
    render(
      <DatabaseCheckbox
        aria-label="select row 2"
        checked={false}
        onChange={() => {}}
        onClick={onClick}
      />,
    )
    const input = screen.getByLabelText('select row 2')

    fireEvent.click(input, { shiftKey: true })

    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onClick.mock.calls[0]![0].shiftKey).toBe(true)
  })

  it('the other modifier keys are copied too', () => {
    const onClick = vi.fn()
    render(
      <DatabaseCheckbox
        aria-label="select row 3"
        checked={false}
        onChange={() => {}}
        onClick={onClick}
      />,
    )
    const input = screen.getByLabelText('select row 3')
    const ring = input.closest('label')

    ring!.dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true, altKey: true }),
    )

    expect(onClick).toHaveBeenCalled()
    expect(onClick.mock.calls[0]![0].ctrlKey).toBe(true)
    expect(onClick.mock.calls[0]![0].altKey).toBe(true)
  })
})
