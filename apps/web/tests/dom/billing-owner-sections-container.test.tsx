/**
 * The lane B wrapper, mounted the way the panel mounts it.
 *
 * This is a behaviour test, not a rendering test. The five sections are stubbed, because what is under
 * test here is the wrapper: how many times each section is mounted, and whether the wrapper adds a page
 * container of its own on top of the panel's.
 *
 * What it proves: each of the five sections appears exactly once, and the wrapper carries no max-width,
 * no horizontal padding and no bottom padding - the panel's `mx-auto w-full max-w-3xl p-6` is the page
 * container, so a second one inset every lane B card 24px further and made it 48px narrower than the
 * lane A cards above it (at 360: a 264px card under a 312px one).
 *
 * What it does not prove: the real layout. There is no layout engine here, so the 360px column widths
 * are owed to a run that takes real pictures of the page.
 */
import React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

vi.mock('@/components/billing/PlanSection', () => ({
  PlanSection: () => <div>PLAN SECTION</div>,
}))
vi.mock('@/components/billing/QuotesSection', () => ({
  QuotesSection: () => <div>QUOTES SECTION</div>,
}))
vi.mock('@/components/billing/SettlementsSection', () => ({
  SettlementsSection: () => <div>SETTLEMENTS SECTION</div>,
}))
vi.mock('@/components/billing/ExemptionsSection', () => ({
  ExemptionsSection: () => <div>EXEMPTIONS SECTION</div>,
}))
vi.mock('@/components/billing/SellerSection', () => ({
  SellerSection: () => <div>SELLER SECTION</div>,
}))

import { BillingOwnerSections } from '@/components/billing/BillingOwnerSections'

const SECTIONS = [
  'PLAN SECTION',
  'QUOTES SECTION',
  'SETTLEMENTS SECTION',
  'EXEMPTIONS SECTION',
  'SELLER SECTION',
]

describe('the lane B wrapper inside the panel', () => {
  it('mounts each section exactly once', () => {
    render(<BillingOwnerSections locale="en" />)
    for (const label of SECTIONS) {
      expect(screen.getAllByText(label)).toHaveLength(1)
    }
  })

  it('adds no page container of its own: the panel owns the width and the padding', () => {
    const { container } = render(<BillingOwnerSections locale="en" />)
    const wrapper = container.firstElementChild as HTMLElement
    const className = wrapper.className

    expect(className).toContain('flex')
    expect(className).not.toMatch(/max-w-/)
    expect(className).not.toMatch(/(^|\s)px-/)
    expect(className).not.toMatch(/(^|\s)pb-/)
    expect(className).not.toMatch(/mx-auto/)
  })
})
