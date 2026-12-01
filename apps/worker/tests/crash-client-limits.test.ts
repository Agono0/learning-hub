/**
 * The client's mirror of the crash limits stays equal to the worker's (spec 22/23 REL-2502/5).
 */
import { CLIENT_CRASH_LIMITS } from '@learning-hub/core/crash-client'
import { describe, expect, it } from 'vitest'
import { CRASH_LIMITS } from '../src/telemetry'

describe('crash limits', () => {
  it('match between the client and the worker', () => {
    for (const [key, value] of Object.entries(CLIENT_CRASH_LIMITS)) {
      expect(CRASH_LIMITS[key as keyof typeof CRASH_LIMITS], key).toBe(value)
    }
  })
})
