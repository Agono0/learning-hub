/**
 * CAP-27 on the inbox row: a private window clip carries a visible badge with its words, a clip from
 * a normal window carries none.
 */
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { PrivateBadge } from '../../src/components/capture/PrivateBadge'

afterEach(cleanup)

describe('the private window badge', () => {
  it('says the clip came from a private window and stays on this device', () => {
    render(<PrivateBadge privateContext />)
    expect(screen.getByText('From a private window. Kept on this device.')).toBeTruthy()
  })

  it('shows nothing for a normal clip or an item stored before the column', () => {
    const { container, rerender } = render(<PrivateBadge privateContext={false} />)
    expect(container.textContent).toBe('')
    rerender(<PrivateBadge privateContext={undefined} />)
    expect(container.textContent).toBe('')
  })
})
