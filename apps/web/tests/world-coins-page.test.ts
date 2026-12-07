/**
 * /world/coins page wiring: SSR renders the loading state with the page
 * header while the ledger fetch is pending; the row-formatting helpers map
 * ledger reasons and signed amounts honestly.
 * Pattern from debate-page.test.ts.
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { en as pageTitles } from '@learning-hub/core/i18n/catalogs/lanes/s4-page-titles'
import WorldCoinsPage, {
  COINS_PAGE_SIZE,
  formatSignedCoins,
  ledgerReasonLabel,
} from '../app/world/coins/page'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('World coins page — SSR loading state', () => {
  it('renders the header and loading placeholders while the ledger fetch is pending', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>(() => {})),
    )
    const html = renderToString(React.createElement(WorldCoinsPage))
    // The sentence a reader sees, and not the key. This render has no server registering the
    // catalogs for it (the page's layout does that in the app), so the old assertion matched the
    // raw key and would have passed just as happily if a key ever reached a real screen.
    expect(html).toContain(pageTitles['s4.page.world-coins.title']!)
    expect(html).not.toContain('s4.page.world-coins.title')
    expect(html).toContain('world-coins-loading')
    expect(html).toContain('/world')
  })
})

describe('ledgerReasonLabel', () => {
  it('maps the five ledger reasons', () => {
    expect(ledgerReasonLabel('verified_review')).toBe('Verified review')
    expect(ledgerReasonLabel('verified_focus_block')).toBe('Verified focus block')
    expect(ledgerReasonLabel('market_purchase')).toBe('Marketplace purchase')
    expect(ledgerReasonLabel('daily_study_goal')).toBe('Daily study goal')
    expect(ledgerReasonLabel('welcome_bonus')).toBe('Welcome bonus')
  })

  it('passes an unknown reason through as stored', () => {
    expect(ledgerReasonLabel('some_future_reason')).toBe('some_future_reason')
  })
})

describe('formatSignedCoins', () => {
  it('signs earnings, spends and zero', () => {
    expect(formatSignedCoins(50)).toBe('+50')
    expect(formatSignedCoins(-30)).toBe('-30')
    expect(formatSignedCoins(0)).toBe('0')
  })
})

describe('paging contract', () => {
  it('requests the shared page size', () => {
    expect(COINS_PAGE_SIZE).toBe(20)
  })
})
