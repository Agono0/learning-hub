import { describe, expect, it } from 'vitest'
import {
  LANDING_INIT_SCRIPT,
  LAST_PATH_KEY,
  isLandingTarget,
  resolveLandingPath,
} from '@/lib/landing-init'

/** Runs the inline script the way the browser would, at one path. */
function run(stored: Record<string, string>, pathname = '/') {
  const replaced: string[] = []
  const localStorage = { getItem: (k: string) => stored[k] ?? null }
  new Function('localStorage', 'location', LANDING_INIT_SCRIPT)(localStorage, {
    pathname,
    replace: (p: string) => replaced.push(p),
  })
  return replaced
}
const j = JSON.stringify

describe('resolveLandingPath', () => {
  it('stays on Today for the default and for anything unknown', () => {
    expect(resolveLandingPath('today', '/planner')).toBeNull()
    expect(resolveLandingPath(null, '/planner')).toBeNull()
    expect(resolveLandingPath('bogus', '/planner')).toBeNull()
  })

  it('sends the root to the planner', () => {
    expect(resolveLandingPath('planner', null)).toBe('/planner')
  })

  it('sends the root to the last visited page when it is a real target', () => {
    expect(resolveLandingPath('last_visited', '/decks/42')).toBe('/decks/42')
  })

  it('refuses the root, settings, external and relative paths', () => {
    for (const bad of [
      '/',
      '/settings',
      '/settings/appearance',
      'https://evil.example',
      '//evil.example',
      'decks/42',
      '',
      null,
    ]) {
      expect(resolveLandingPath('last_visited', bad)).toBeNull()
    }
  })

  it('isLandingTarget agrees with the rule', () => {
    expect(isLandingTarget('/planner')).toBe(true)
    expect(isLandingTarget('/settings')).toBe(false)
    expect(isLandingTarget('/settings-notes')).toBe(true)
  })
})

describe('LANDING_INIT_SCRIPT matches the function', () => {
  it('does nothing at the root for the default', () => {
    expect(run({})).toEqual([])
    expect(run({ 'appearance.landing-page': j('today'), [LAST_PATH_KEY]: j('/decks/42') })).toEqual(
      [],
    )
  })

  it('redirects to the planner', () => {
    expect(run({ 'appearance.landing-page': j('planner') })).toEqual(['/planner'])
  })

  it('redirects to the last visited page', () => {
    const stored = { 'appearance.landing-page': j('last_visited'), [LAST_PATH_KEY]: j('/decks/42') }
    expect(run(stored)).toEqual(['/decks/42'])
  })

  it('falls back to Today when the remembered path is refused', () => {
    for (const bad of [
      '/',
      '/settings',
      '/settings/appearance',
      'https://evil.example',
      '//evil.example',
    ]) {
      const stored = { 'appearance.landing-page': j('last_visited'), [LAST_PATH_KEY]: j(bad) }
      expect(run(stored)).toEqual([])
    }
  })

  it('never bounces a deep link or a refresh', () => {
    const stored = { 'appearance.landing-page': j('planner') }
    expect(run(stored, '/decks/42')).toEqual([])
    expect(run(stored, '/settings')).toEqual([])
  })

  it('does not throw on corrupt storage', () => {
    expect(() => run({ 'appearance.landing-page': '{bad' })).not.toThrow()
    expect(run({ 'appearance.landing-page': '{bad' })).toEqual([])
  })
})
