/**
 * The back control in an installed app. A page added to the home screen runs
 * without an address bar or a back button, and iOS has no system back button,
 * so the shell has to carry one - but a browser tab already has one and must
 * not get a second.
 */
import { describe, expect, it } from 'vitest'
import { backTarget, canGoBack, isStandalone } from '../src/lib/standalone'

describe('backTarget', () => {
  it('stays out of the way in a browser tab, even with history', () => {
    expect(backTarget({ pathname: '/review', standalone: false, canGoBack: true })).toBeNull()
  })

  it('goes back through history on a deep screen in an installed app', () => {
    expect(backTarget({ pathname: '/review', standalone: true, canGoBack: true })).toBe('history')
  })

  it('goes home when a cold launch lands on a deep link with no history', () => {
    expect(backTarget({ pathname: '/decks/abc', standalone: true, canGoBack: false })).toBe('home')
  })

  it('hides on the top level when there is nowhere to go', () => {
    expect(backTarget({ pathname: '/', standalone: true, canGoBack: false })).toBeNull()
    expect(backTarget({ pathname: null, standalone: true, canGoBack: false })).toBeNull()
  })
})

describe('standalone detection', () => {
  const win = (standalone?: boolean, matches = false) =>
    ({
      navigator: { standalone },
      matchMedia: () => ({ matches }),
    }) as unknown as Window

  it('reads the iOS flag', () => {
    expect(isStandalone(win(true))).toBe(true)
  })

  it('reads the display-mode query every other platform exposes', () => {
    expect(isStandalone(win(undefined, true))).toBe(true)
    expect(isStandalone(win(undefined, false))).toBe(false)
  })
})

describe('canGoBack', () => {
  const win = (navigation?: { canGoBack: boolean }, length = 1) =>
    ({ navigation, history: { length } }) as unknown as Window

  it('prefers the Navigation API, which knows the entry stays in the app', () => {
    expect(canGoBack(win({ canGoBack: false }, 3))).toBe(false)
    expect(canGoBack(win({ canGoBack: true }, 1))).toBe(true)
  })

  it('falls back to history length where the Navigation API is missing', () => {
    expect(canGoBack(win(undefined, 3))).toBe(true)
    expect(canGoBack(win(undefined, 1))).toBe(false)
  })
})
