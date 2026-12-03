/**
 * PLAT-1032 — backup inbound body limit. The limit counts bytes that arrive, the header is only a
 * quick refusal, and an over-limit upload never reaches restore logic.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  arrivalExceedsCap,
  reachesRestoreOnOverLimit,
  resetsConnection,
  trustsContentLength,
} from '../src/platform-backup-body-limit'

const route = readFileSync(
  new URL('../../../apps/web/src/server/handlers/backup/route.ts', import.meta.url),
  'utf8',
)

const cap = Number(
  /const MAX_BACKUP_BODY_BYTES = ([\d\s*]+)/
    .exec(route)?.[1]
    ?.replace(/\s/g, '')
    .split('*')
    .reduce((a, b) => a * Number(b), 1),
)

describe('the cap is the shipped one', () => {
  it('matches MAX_BACKUP_BODY_BYTES in the route', () => {
    expect(cap).toBe(64 * 1024 * 1024)
  })
})

describe('the arrival count is the limit (rule 1)', () => {
  it('passes up to the cap and fails above it', () => {
    expect(arrivalExceedsCap(cap, cap)).toBe(false)
    expect(arrivalExceedsCap(cap + 1, cap)).toBe(true)
  })

  it('never trusts a declared length', () => {
    expect(trustsContentLength()).toBe(false)
  })

  it('the shipped handler reads the body through the bounded reader', () => {
    expect(route).toContain('readBoundedJson(req, maxBytes)')
    expect(route).toContain("req.headers.get('content-length')")
  })
})

describe('over-limit uploads stop before restore (rules 3 and 4)', () => {
  it('never reaches restore and is not a reset connection', () => {
    expect(reachesRestoreOnOverLimit()).toBe(false)
    expect(resetsConnection()).toBe(false)
  })
})
