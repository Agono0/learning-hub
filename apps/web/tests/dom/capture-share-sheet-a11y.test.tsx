/**
 * CAX-007 on the share page: one h1, panel titles as h2, a polite live region with the waiting
 * count, and every control named as an action (spec 17.10).
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

vi.mock('../../src/components/capture/ShareStudio', () => ({
  ShareStudio: () => <section aria-label="studio" />,
}))
vi.mock('../../src/components/capture/CaptureTools', () => ({
  CaptureTools: () => <section aria-label="tools" />,
}))
vi.mock('../../src/lib/capture-outbox-store', () => ({
  OUTBOX_ACCOUNT: 'acct',
  clearOfflineCaches: async () => true,
  drainLocalOutbox: async () => ({ sent: 0 }),
  localOutboxStore: {
    list: async () => [],
    remove: async () => {},
    onChange: () => () => {},
    isHeld: () => false,
  },
}))

import CaptureSharePage from '../../app/capture/share/page'

afterEach(cleanup)

describe('capture share page accessibility', () => {
  it('has one h1 and demotes panel titles to h2', async () => {
    const { container } = render(<CaptureSharePage />)
    await screen.findByRole('status')
    expect(container.querySelectorAll('h1')).toHaveLength(1)
    expect(container.querySelectorAll('h2').length).toBeGreaterThanOrEqual(2)
    expect(container.querySelectorAll('h3,h4,h5,h6')).toHaveLength(0)
  })

  it('keeps a polite live region present at load', async () => {
    render(<CaptureSharePage />)
    const region = await screen.findByRole('status')
    expect(region.getAttribute('aria-live')).toBe('polite')
    expect(region.textContent).toMatch(/\S/)
  })

  it('announces the arriving share count', async () => {
    window.history.pushState({}, '', '/capture/share?text=hello')
    render(<CaptureSharePage />)
    const region = await screen.findByRole('status')
    await vi.waitFor(() => expect(region.textContent).toMatch(/1 items? shared/))
    window.history.pushState({}, '', '/')
  })

  it('names the scan controls as actions', async () => {
    render(<CaptureSharePage />)
    const input = await screen.findByRole('textbox')
    fireEvent.change(input, { target: { value: 'https://example.com/a' } })
    for (const el of screen.getAllByRole('button')) {
      expect((el.getAttribute('aria-label') ?? el.textContent ?? '').trim()).not.toBe('')
    }
    expect(screen.getByRole('link', { name: /Open the scanned link/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Save the scanned code/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Clear offline data/ })).toBeTruthy()
  })
})
