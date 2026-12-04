/** The unsaved warning on a saved page (BIN-002): silent when clean, counted in words, resettable. */
import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { UnsavedChanges } from '../../src/components/settings/UnsavedChanges'

afterEach(cleanup)

describe('unsaved changes', () => {
  it('renders nothing when nothing is pending', () => {
    const { container } = render(<UnsavedChanges dirty={[]} onReset={() => {}} />)
    expect(container.textContent).toBe('')
  })

  it('counts what is pending, resets on request and guards the tab', () => {
    const onReset = vi.fn()
    const { rerender } = render(<UnsavedChanges dirty={['theme', 'aiModel']} onReset={onReset} />)
    expect(screen.getByText('2 changes are not saved')).toBeTruthy()
    const event = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Reset to the saved values' }))
    expect(onReset).toHaveBeenCalledTimes(1)
    rerender(<UnsavedChanges dirty={[]} onReset={onReset} />)
    const after = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(after)
    expect(after.defaultPrevented).toBe(false)
  })
})
