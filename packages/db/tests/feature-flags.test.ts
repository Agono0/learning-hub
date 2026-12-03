/**
 * The feature-flag store: a flag written here is the snapshot `evaluateFlag` reads, flipping its
 * rollout share changes what the gate answers, and an unreachable store falls back to the caller's
 * last good snapshot instead of reading every flag off.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { defineFlag, evaluateFlag, gatedSurface } from '@learning-hub/core/flags/evaluate'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-feature-flags-')), 'db.db')

let db: typeof import('@learning-hub/db')

beforeAll(async () => {
  db = await import('@learning-hub/db')
  await db.initDb({ path: process.env.LEARNING_HUB_DB })
})

const definition = () => {
  const defined = defineFlag({
    name: 'quotes.library',
    gates: 'the quotes library screen',
    ownerId: 'owner-1',
    createdAt: '2026-12-03T00:00:00.000Z',
    surfaces: ['/quotes', '/api/quotes'],
    rolloutPercent: 0,
  })
  if (!defined.ok) throw new Error(defined.reason)
  return defined.flag
}

describe('feature flag store', () => {
  it('hands evaluateFlag the snapshot it expects, and a flip changes what the gate answers', () => {
    const flag = definition()
    db.writeFlag(flag)
    const off = evaluateFlag({
      flagName: flag.name,
      workspaceId: 'ws-1',
      store: db.readFlagStore(),
      lastGoodSnapshot: null,
    })
    expect(off.enabled).toBe(false)
    expect(off.reason).toBe('the flag is off for everyone')
    expect(gatedSurface({ enabled: off.enabled })).toEqual({
      route: false,
      affordance: false,
      event: false,
    })

    expect(db.flipFlag(flag.name, 100)?.rolloutPercent).toBe(100)
    const on = evaluateFlag({
      flagName: flag.name,
      workspaceId: 'ws-1',
      store: db.readFlagStore(),
      lastGoodSnapshot: null,
    })
    expect(on.enabled).toBe(true)
    expect(on.source).toBe('snapshot')
    expect(gatedSurface({ enabled: on.enabled }).route).toBe(true)
  })

  it('keeps the surfaces it was defined with, through the store round trip', () => {
    expect(db.readFlag('quotes.library')?.surfaces).toEqual(['/quotes', '/api/quotes'])
  })

  it('falls back to the last good snapshot when the store cannot be read', () => {
    const flag = definition()
    const answer = evaluateFlag({
      flagName: flag.name,
      workspaceId: 'ws-1',
      store: { reachable: false, snapshot: {} },
      lastGoodSnapshot: { [flag.name]: { ...flag, rolloutPercent: 100 } },
    })
    expect(answer.enabled).toBe(true)
    expect(answer.source).toBe('last_good')
  })

  it('answers null when flipping a flag that was never defined', () => {
    expect(db.flipFlag('never.defined', 50)).toBeNull()
  })
})
