import { describe, expect, it } from 'vitest'
import {
  APP_TAB_TITLE,
  formatSessionTitleTime,
  sessionTitle,
  sessionTitleActive,
} from '../src/ambient/session-title'

describe('a running session in the tab title (AMB-12200)', () => {
  it('shows the time beside the app name, once', () => {
    expect(sessionTitle(1499, 'en', 'latn')).toBe('24:59 · Learning HUB')
    expect(sessionTitle(1499, 'en', 'latn').match(/24:59/g)).toHaveLength(1)
  })

  it('keeps the app name in the title', () => {
    expect(sessionTitle(65, 'en', 'latn')).toContain(APP_TAB_TITLE)
  })

  it('writes the reader digits, the same figure the plate draws', () => {
    expect(formatSessionTitleTime(1499, 'ar', 'arab')).toBe('\u0662\u0664:\u0665\u0669')
    expect(sessionTitle(1499, 'ar', 'arab')).toBe('\u0662\u0664:\u0665\u0669 \u00b7 Learning HUB')
    expect(formatSessionTitleTime(5400, 'en', 'latn')).toBe('90:00')
  })

  it('floors the figure so it never runs ahead of the clock', () => {
    expect(sessionTitle(59.9, 'en', 'latn')).toBe('0:59 · Learning HUB')
    expect(formatSessionTitleTime(3600, 'en', 'latn')).toBe('60:00')
  })

  it('leaves the app name alone at zero, with no zero shown', () => {
    expect(sessionTitle(0, 'en', 'latn')).toBe(APP_TAB_TITLE)
    expect(sessionTitle(-3, 'en', 'latn')).toBe(APP_TAB_TITLE)
  })

  it('leaves the app name alone when there is no session', () => {
    expect(sessionTitle(null, 'en', 'latn')).toBe(APP_TAB_TITLE)
    expect(sessionTitle(undefined, 'en', 'latn')).toBe(APP_TAB_TITLE)
    expect(sessionTitle(Number.NaN, 'en', 'latn')).toBe(APP_TAB_TITLE)
  })

  it('reports whether the title is showing a session', () => {
    expect(sessionTitleActive(1499)).toBe(true)
    expect(sessionTitleActive(0)).toBe(false)
    expect(sessionTitleActive(null)).toBe(false)
  })
})
