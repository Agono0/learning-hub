/** One named breakpoint set (DSG-900). */
import { describe, expect, it } from 'vitest'
import {
  BREAKPOINTS,
  PRINT_BREAKPOINT,
  ZOOM_NARROWING_THRESHOLD,
  breakpointFor,
  printBreakpoint,
  queryKind,
  responsiveWidth,
  zoomAdjustedWidth,
} from '../src/designer/breakpoints'

describe('values', () => {
  it('holds the five names and their minimums in one constant', () => {
    expect(BREAKPOINTS).toEqual({ xs: 0, sm: 480, md: 768, lg: 1100, xl: 1440 })
  })

  it('resolves each edge and one pixel below it', () => {
    expect(breakpointFor(479)).toBe('xs')
    expect(breakpointFor(480)).toBe('sm')
    expect(breakpointFor(767)).toBe('sm')
    expect(breakpointFor(768)).toBe('md')
    expect(breakpointFor(1099)).toBe('md')
    expect(breakpointFor(1100)).toBe('lg')
    expect(breakpointFor(1439)).toBe('lg')
    expect(breakpointFor(1440)).toBe('xl')
    expect(breakpointFor(1920)).toBe('xl')
  })
})

describe('measurement', () => {
  it('measures a page body as a container and a full screen surface as the viewport', () => {
    expect(queryKind('page-body')).toBe('container')
    expect(queryKind('full-screen')).toBe('viewport')
    expect(
      responsiveWidth({ surface: 'page-body', columnWidthPx: 320, viewportWidthPx: 1440 }),
    ).toBe(320)
    expect(
      responsiveWidth({ surface: 'full-screen', columnWidthPx: 320, viewportWidthPx: 1440 }),
    ).toBe(1440)
  })

  it('steps one name narrower above 150 percent zoom', () => {
    expect(ZOOM_NARROWING_THRESHOLD).toBe(1.5)
    expect(zoomAdjustedWidth(1440, 1)).toBe(1440)
    expect(zoomAdjustedWidth(1440, 1.6)).toBe(1100)
    expect(zoomAdjustedWidth(480, 2)).toBe(0)
  })

  it('always prints at lg', () => {
    expect(PRINT_BREAKPOINT).toBe('lg')
    expect(printBreakpoint()).toBe('lg')
  })
})
