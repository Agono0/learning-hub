import { describe, expect, it } from 'vitest'
import {
  BACKGROUND_SCHEDULERS,
  OFFLINE_INDICATOR_DELAY_MS,
  READ_TIMEOUT_MS,
  UPLOAD_TIMEOUT_MS,
  atsExceptions,
  certificatePinningInScope,
  cleartextAllowed,
  deviceIdInHeaders,
  handlesProxyCredentials,
  meteredTransferMultiplier,
  offlineBlocksLocalFeatures,
  offlineDetected,
  proxyConfigSource,
  rawBackgroundSockets,
  retryAllowed,
  wakeLockForPolling,
} from '../src/platform-network'

describe('http client', () => {
  it('uses the system proxy and never handles its credentials (PLAT-350)', () => {
    expect(proxyConfigSource()).toBe('system')
    expect(handlesProxyCredentials()).toBe(false)
  })

  it('bounds timeouts and retries only idempotent requests (PLAT-350 rule 3)', () => {
    expect(READ_TIMEOUT_MS).toBe(15000)
    expect(UPLOAD_TIMEOUT_MS).toBe(60000)
    expect(retryAllowed(true)).toBe(true)
    expect(retryAllowed(false)).toBe(false)
    expect(deviceIdInHeaders()).toBe(false)
  })
})

describe('offline and tls', () => {
  it('needs failing requests plus the hint to declare offline (PLAT-351)', () => {
    expect(offlineDetected(true, true)).toBe(true)
    expect(offlineDetected(false, true)).toBe(false)
    expect(offlineDetected(true, false)).toBe(false)
    expect(OFFLINE_INDICATOR_DELAY_MS).toBe(2000)
    expect(offlineBlocksLocalFeatures()).toBe(false)
  })

  it('is TLS-only with no exceptions and no v1 pinning (PLAT-352)', () => {
    expect(cleartextAllowed()).toBe(false)
    expect(atsExceptions()).toEqual([])
    expect(certificatePinningInScope()).toBe(false)
  })
})

describe('background network', () => {
  it('runs through platform schedulers only (PLAT-353)', () => {
    expect(BACKGROUND_SCHEDULERS).toContain('workmanager')
    expect(BACKGROUND_SCHEDULERS).toHaveLength(3)
    expect(rawBackgroundSockets()).toBe(false)
    expect(wakeLockForPolling()).toBe(false)
  })

  it('shrinks transfers on metered connections (PLAT-353 rule 4)', () => {
    expect(meteredTransferMultiplier(true)).toBe(0.25)
    expect(meteredTransferMultiplier(false)).toBe(1)
  })
})
