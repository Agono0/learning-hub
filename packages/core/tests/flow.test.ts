import { describe, expect, it } from 'vitest'
import {
  PAGE_FLOW_MODES,
  isPagedMode,
  pageFlowMode,
  pagesPerView,
  positionAfterModeSwitch,
  turnForKey,
} from '../src/reading/flow'

describe('page flow modes', () => {
  it('offers three named modes', () => {
    expect(PAGE_FLOW_MODES.map((m) => m.id)).toEqual(['scroll', 'page', 'paged'])
    for (const mode of PAGE_FLOW_MODES) expect(mode.nameKey).toMatch(/^l6\.reader\.flow\./)
  })

  it('falls back to continuous scroll for a missing or odd value', () => {
    expect(pageFlowMode(undefined)).toBe('scroll')
    expect(pageFlowMode('sideways')).toBe('scroll')
    expect(pageFlowMode('paged')).toBe('paged')
  })

  it('knows which modes turn pages', () => {
    expect(isPagedMode('scroll')).toBe(false)
    expect(isPagedMode('page')).toBe(true)
  })
})

describe('turning a page', () => {
  it('turns forward on the right arrow and the page-down key', () => {
    expect(turnForKey('ArrowRight')).toEqual({ direction: 'next', instant: false })
    expect(turnForKey('PageDown')).toEqual({ direction: 'next', instant: false })
  })

  it('swaps the arrows in a right-to-left document', () => {
    expect(turnForKey('ArrowLeft', { rtl: true })).toEqual({ direction: 'next', instant: false })
    expect(turnForKey('ArrowRight', { rtl: true })).toEqual({
      direction: 'previous',
      instant: false,
    })
  })

  it('turns instantly when the reader asked for less motion', () => {
    expect(turnForKey('ArrowRight', { reducedMotion: true })?.instant).toBe(true)
  })

  it('leaves other keys alone', () => {
    expect(turnForKey('j')).toBeNull()
  })
})

describe('switching modes', () => {
  it('keeps the share of the document the reader was at', () => {
    const moved = positionAfterModeSwitch('scroll', 'page', {
      page: 4,
      pageCount: 10,
      fraction: 0.5,
    })
    expect(moved.page).toBe(6)
    expect(moved.fraction).toBe(0.5)
  })

  it('keeps the page when going back to scroll', () => {
    const moved = positionAfterModeSwitch('page', 'scroll', {
      page: 7,
      pageCount: 10,
      fraction: 0.7,
    })
    expect(moved.page).toBe(7)
    expect(moved.fraction).toBe(0.7)
  })

  it('pairs pages only on a wide screen in paged mode', () => {
    expect(pagesPerView('paged', 1200)).toBe(2)
    expect(pagesPerView('paged', 600)).toBe(1)
    expect(pagesPerView('page', 1200)).toBe(1)
  })
})
