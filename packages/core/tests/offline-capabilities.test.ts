/**
 * @file packages/core/tests/offline-capabilities.test.ts
 * @description What works offline, and what says it cannot (ODN-003).
 *
 * The cases pin both directions of the table: the features the spec says work with the network off,
 * and the ones that must be blocked with a reason rather than failing generically. A feature nobody
 * listed is the interesting case, because that is where a screen would otherwise pretend.
 */

import { describe, expect, it } from 'vitest'
import {
  auditCapabilities,
  OFFLINE_CAPABILITIES,
  offlineCapability,
  offlineReasonKey,
  queuesOffline,
  retriesOnReconnect,
  worksOffline,
} from '../src/offline/capabilities'

describe('the six offline-capable features work (rule 1 to 5)', () => {
  it('reads and annotates a downloaded document', () => {
    expect(worksOffline('document.read')).toBe(true)
    expect(worksOffline('document.annotate')).toBe(true)
  })

  it('captures into the inbox and queues the change', () => {
    expect(queuesOffline('capture.inbox')).toBe(true)
    expect(retriesOnReconnect('capture.inbox')).toBe(true)
  })

  it('reviews cards already on the device', () => {
    expect(worksOffline('review.session')).toBe(true)
    expect(queuesOffline('review.session')).toBe(false)
  })

  it('searches the local index but says it is the local copy', () => {
    expect(worksOffline('library.search')).toBe(true)
    expect(offlineReasonKey('library.search')).toBe('offline.search.localOnly')
  })
})

describe('anything needing the server is blocked and says why (rule 6, 7)', () => {
  it('blocks import, export and account changes', () => {
    for (const feature of ['library.import', 'library.export', 'account.change']) {
      expect(worksOffline(feature)).toBe(false)
      expect(offlineReasonKey(feature)).toBe('offline.blocked.needsServer')
    }
  })

  it('keeps the action coming back when the connection does', () => {
    expect(retriesOnReconnect('library.export')).toBe(true)
  })

  it('states a reason for a feature nobody listed instead of pretending it works', () => {
    const unknown = offlineCapability('something.new')
    expect(unknown.level).toBe('blocked')
    expect(unknown.reasonKey).toBe('offline.blocked.unknown')
    expect(worksOffline('something.new')).toBe(false)
  })
})

describe('a feature that works says nothing', () => {
  it('has no reason line for reading, reviewing and annotating', () => {
    expect(offlineReasonKey('document.read')).toBeNull()
    expect(offlineReasonKey('review.session')).toBeNull()
    expect(offlineReasonKey('document.annotate')).toBeNull()
  })
})

describe('the table audits clean', () => {
  it('states a reason for every blocked and read-only row, and none for the rest', () => {
    expect(auditCapabilities()).toEqual([])
  })

  it('lists each feature once', () => {
    const features = OFFLINE_CAPABILITIES.map((row) => row.feature)
    expect(new Set(features).size).toBe(features.length)
  })

  it('carries catalog keys, never sentences', () => {
    for (const row of OFFLINE_CAPABILITIES) {
      if (!row.reasonKey) continue
      expect(row.reasonKey).toMatch(/^offline\.[A-Za-z0-9.]+$/)
    }
  })
})
