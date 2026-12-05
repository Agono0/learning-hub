import { describe, expect, it } from 'vitest'
import { RETRY_MAX_ATTEMPTS, classifyError } from '../src/errors'
import {
  HUB_WORKER_DB_PATH,
  SEAM_ENTRY_POINTS,
  effectiveAttempts,
  hubApiFailure,
  isHostFilesystemPath,
  mutationRetryHelper,
  onlineForClassification,
  retryBackoffMs,
  retryErrorSurface,
  retryableMethod,
  usesHubWorker,
} from '../src/platform-transport'

describe('transport seam (PLAT-946)', () => {
  it('exposes the seam entry points UI code uses instead of fetch (rule 1)', () => {
    expect(SEAM_ENTRY_POINTS).toContain('apiGet')
    expect(SEAM_ENTRY_POINTS).toContain('hubFetch')
  })

  it('selects the hub worker for Tauri or a static export build (rule 4)', () => {
    expect(usesHubWorker(true, false)).toBe(true)
    expect(usesHubWorker(false, true)).toBe(true)
    expect(usesHubWorker(false, false)).toBe(false)
  })

  it('keeps the worker on its fixed virtual path (rule 5)', () => {
    expect(HUB_WORKER_DB_PATH).toBe('/learning-hub.db')
    expect(isHostFilesystemPath('/Users/me/learning-hub.db')).toBe(true)
    expect(isHostFilesystemPath(HUB_WORKER_DB_PATH)).toBe(false)
  })

  it('normalizes both transports into the same failure shape (rule 3)', () => {
    const failure = hubApiFailure(404, 'Not found', { resource: 'deck' })
    expect(failure.name).toBe('HubApiError')
    expect(failure.status).toBe(404)
    expect(failure.detail).toEqual({ resource: 'deck' })
  })
})

describe('GET-only retry policy (PLAT-954)', () => {
  it('retries GET and never a mutation (rule 1)', () => {
    expect(retryableMethod('GET')).toBe(true)
    expect(retryableMethod('POST')).toBe(false)
    expect(retryableMethod('PUT')).toBe(false)
    expect(retryableMethod('PATCH')).toBe(false)
    expect(retryableMethod('DELETE')).toBe(false)
    expect(mutationRetryHelper()).toBeNull()
  })

  it('never exceeds core policy cap, whatever the caller asks for (rule 3)', () => {
    expect(effectiveAttempts()).toBe(RETRY_MAX_ATTEMPTS)
    expect(effectiveAttempts(5)).toBe(RETRY_MAX_ATTEMPTS)
    expect(effectiveAttempts(1)).toBe(1)
    expect(effectiveAttempts(0)).toBe(1)
  })

  it('backs off with growing delays (rule 2)', () => {
    const first = retryBackoffMs(1)
    const second = retryBackoffMs(2)
    expect(first).toBeGreaterThan(0)
    expect(second).toBeGreaterThan(first)
  })

  it('shows a retry button only where the classification allows one (acceptance 4)', () => {
    const offline = classifyError(new TypeError('Failed to fetch'), { online: false })
    const badRequest = classifyError({ status: 400, message: 'Bad request' }, { online: true })
    expect(retryErrorSurface(offline).showRetryButton).toBe(true)
    expect(retryErrorSurface(badRequest).showRetryButton).toBe(false)
    expect(retryErrorSurface(offline).title).toBe(offline.title)
    expect(retryErrorSurface(offline).recovery).toBe(offline.recovery)
  })

  it('classifies as online when the browser value is unknown (rule 4)', () => {
    expect(onlineForClassification(null)).toBe(true)
    expect(onlineForClassification(false)).toBe(false)
  })
})
