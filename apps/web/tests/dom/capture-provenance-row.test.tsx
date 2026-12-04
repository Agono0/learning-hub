/**
 * CAP-35 in the item properties: the row says where the item came from and shows no raw key.
 */
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { ProvenanceRow } from '../../src/components/capture/ProvenanceRow'

afterEach(cleanup)

describe('the provenance row', () => {
  it('says Shared from Chrome', () => {
    const { container } = render(
      <ProvenanceRow provenance={{ surface: 'share', sourceApp: 'Chrome', senderAddress: null }} />,
    )
    expect(container.textContent).toBe('Shared from Chrome')
    expect(container.textContent).not.toMatch(/capture\.provenance/)
  })

  it('says the sender for mail, and the unknown app words for an unnamed share', () => {
    const { container, rerender } = render(
      <ProvenanceRow provenance={{ surface: 'mail', sourceApp: null, senderAddress: 'a@b.co' }} />,
    )
    expect(screen.getByText('a@b.co')).toBeTruthy()
    rerender(
      <ProvenanceRow provenance={{ surface: 'share', sourceApp: null, senderAddress: null }} />,
    )
    expect(container.textContent).toBe('Shared from an unknown app')
  })

  it('shows nothing for an item with no provenance or a quick capture', () => {
    const { container, rerender } = render(<ProvenanceRow provenance={null} />)
    expect(container.textContent).toBe('')
    rerender(
      <ProvenanceRow provenance={{ surface: 'quick', sourceApp: null, senderAddress: null }} />,
    )
    expect(container.textContent).toBe('')
  })
})
