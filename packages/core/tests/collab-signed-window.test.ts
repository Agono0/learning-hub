/**
 * One signed-request window, not two. The co-editing session and the worker's signed-request ladder
 * read the same constant, so a change to the window cannot land on one side only. The behaviour test
 * pins the join boundary; the source test pins where the number comes from.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { SIGNED_REQUEST_WINDOW_MS } from '../src/identity-crypto'
import { SessionRegistry } from '../src/collaborative/session'

const join = (now: number, signedAt: number) => ({
  pageId: 'p1',
  userId: 'u1',
  deviceId: 'd1',
  tabId: 't1',
  signedAt,
  now,
  canRead: true,
  canEdit: true,
})

describe('the co-editing session and the signed-request window', () => {
  it('admits a request exactly at the window and refuses one a millisecond past it', () => {
    const now = 1_700_000_000_000
    const atWindow = new SessionRegistry({ makeId: () => 's1' }).join(
      join(now, now - SIGNED_REQUEST_WINDOW_MS),
    )
    expect(atWindow.ok).toBe(true)
    const past = new SessionRegistry({ makeId: () => 's2' }).join(
      join(now, now - SIGNED_REQUEST_WINDOW_MS - 1),
    )
    expect(past.ok).toBe(false)
    if (!past.ok) expect(past.code).toBe('signature_expired')
  })

  it('takes the window from identity-crypto instead of declaring its own', () => {
    const path = fileURLToPath(new URL('../src/collaborative/session.ts', import.meta.url))
    const source = readFileSync(path, 'utf8')
    expect(source).toContain("import { SIGNED_REQUEST_WINDOW_MS } from '../identity-crypto'")
    expect(source).not.toMatch(/export const SIGNED_REQUEST_WINDOW_MS/)
  })

  it('reads 5 minutes', () => {
    expect(SIGNED_REQUEST_WINDOW_MS).toBe(5 * 60_000)
  })
})
