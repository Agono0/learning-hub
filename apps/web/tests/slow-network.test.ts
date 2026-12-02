/**
 * @file apps/web/tests/slow-network.test.ts
 * @description Slow network mode: what the shell stops loading and what it says (spec 16.15 ODN-006).
 *
 * The failure this guards against is a reader on a two-bar connection waiting on a full-size cover, a
 * web font and a background prefetch while the page they wanted sits there.
 */

import { describe, expect, it } from 'vitest'
import {
  defersDocumentImages,
  INITIAL_CONNECTION,
  loadingModeFor,
  observeConnection,
  offersCancelForLongRequests,
  pausesBackgroundWork,
  SLOW_RTT_MS,
  thumbnailWidth,
  usesLocalFonts,
} from '../src/platform/connectivity'

describe('three things make a link slow (rule 1 to 4)', () => {
  it('stays full on a fast link', () => {
    expect(loadingModeFor({ state: 'online', effectiveType: '4g', rttMs: 50 })).toBe('full')
  })

  it('reduces when the reader asked to save data', () => {
    expect(loadingModeFor({ state: 'online', saveData: true, effectiveType: '4g' })).toBe('reduced')
  })

  it('reduces on the slow effective types', () => {
    for (const type of ['slow-2g', '2g', '3g', '3G']) {
      expect(loadingModeFor({ state: 'online', effectiveType: type })).toBe('reduced')
    }
  })

  it('reduces when a round trip is slower than the limit', () => {
    expect(loadingModeFor({ state: 'online', rttMs: SLOW_RTT_MS })).toBe('full')
    expect(loadingModeFor({ state: 'online', rttMs: SLOW_RTT_MS + 1 })).toBe('reduced')
  })

  it('reduces when the connection is not online, because there is nothing to fetch', () => {
    expect(loadingModeFor({ state: 'offline', effectiveType: '4g' })).toBe('reduced')
    expect(loadingModeFor({ state: 'server_down', effectiveType: '4g' })).toBe('reduced')
  })

  it('ignores a quality report it cannot read', () => {
    expect(loadingModeFor({ state: 'online', effectiveType: '', rttMs: Number.NaN })).toBe('full')
  })
})

describe('a reduced link loads less, and says so through its loading states', () => {
  it('asks for half the width, and never for less than an icon', () => {
    expect(thumbnailWidth('full', 800)).toBe(800)
    expect(thumbnailWidth('reduced', 800)).toBe(400)
    expect(thumbnailWidth('reduced', 40)).toBe(32)
  })

  it('pauses background work and waits for a tap before a document image', () => {
    expect(pausesBackgroundWork('reduced')).toBe(true)
    expect(defersDocumentImages('reduced')).toBe(true)
    expect(pausesBackgroundWork('full')).toBe(false)
    expect(defersDocumentImages('full')).toBe(false)
  })

  it('uses the local font stack rather than waiting on a download', () => {
    expect(usesLocalFonts('reduced')).toBe(true)
    expect(usesLocalFonts('full')).toBe(false)
  })

  it('offers a cancel on a long request instead of an endless spinner', () => {
    expect(offersCancelForLongRequests('reduced')).toBe(true)
    expect(offersCancelForLongRequests('full')).toBe(false)
  })
})

describe('recovery needs no reload (rule 7)', () => {
  it('goes back to full loading when the link recovers', () => {
    const recovered = observeConnection({
      platformOnline: true,
      probeReachable: true,
      apiReachable: true,
      previous: INITIAL_CONNECTION,
      nowMs: 0,
    })
    expect(loadingModeFor({ state: recovered.visible, effectiveType: '4g' })).toBe('full')
  })
})
