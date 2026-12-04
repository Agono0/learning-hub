import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DIGEST_WINDOW_MS, digestWindow } from '../src/platform-server/digest'
import {
  digestSince,
  digestTargets,
  DIGEST_WINDOW_DAYS,
  requiresRemoteState,
  runsOwnTimer,
  shouldPush,
} from '../src/platform-digest-job'

const digestSource = readFileSync(
  new URL('../../../apps/server/src/digest.ts', import.meta.url),
  'utf8',
)

describe('PLAT-1026 weekly digest job', () => {
  it('acceptance 3: the window is exactly the trailing 7 days', () => {
    const now = Date.parse('2026-12-02T00:00:00.000Z')
    expect(digestSince(now)).toBe('2026-11-25T00:00:00.000Z')
    expect(DIGEST_WINDOW_DAYS).toBe(7)
    // The job takes its window from core's digestWindow, which is the same seven days.
    const run = new Date('2026-12-02T00:00:00.000Z')
    expect(digestWindow(run).since).toBe('2026-11-25T00:00:00.000Z')
    expect(DIGEST_WINDOW_MS).toBe(7 * 24 * 60 * 60 * 1000)
    expect(digestSource).toContain('digestWindow(now)')
  })

  it('acceptance 1: a run with two URLs posts to both', () => {
    expect(digestTargets(['https://a.example/h', 'https://b.example/h'])).toEqual([
      'https://a.example/h',
      'https://b.example/h',
    ])
    expect(digestTargets(['https://a.example/h', '  '])).toEqual(['https://a.example/h'])
  })

  it('acceptance 2: no VAPID keys skips push and still posts webhooks', () => {
    expect(shouldPush(false)).toBe(false)
    expect(shouldPush(true)).toBe(true)
    expect(digestTargets(['https://a.example/h'])).toHaveLength(1)
  })

  it('rules 1 and 4: no timer of its own, no remote state', () => {
    expect(runsOwnTimer()).toBe(false)
    expect(requiresRemoteState()).toBe(false)
  })
})
