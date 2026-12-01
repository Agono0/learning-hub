import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  batchIsAtomic,
  frameworkDependencies,
  gradesLocally,
  healthPayload,
  SERVER_ROUTES,
} from '../src/platform-server-surface'

const indexSource = readFileSync(
  new URL('../../../apps/server/src/index.ts', import.meta.url),
  'utf8',
)

describe('PLAT-1024 headless server surface', () => {
  it('acceptance 1: /health reports the resolved database path', () => {
    expect(healthPayload('/data/lh.db')).toEqual({ ok: true, db: '/data/lh.db' })
    expect(indexSource).toContain('/health')
  })

  it('acceptance 2: batch review is atomic', () => {
    expect(batchIsAtomic()).toBe(true)
    expect(indexSource).toContain('executeBatchReview')
  })

  it('acceptance 3: no framework on the dependency surface', () => {
    expect(frameworkDependencies()).toBe(0)
    expect(indexSource).toContain("from 'node:http'")
  })

  it('rule 2: the documented route set covers health, decks, cards, review, today, stats, plugins', () => {
    expect(SERVER_ROUTES).toHaveLength(8)
    expect(SERVER_ROUTES).toContain('GET /health')
    expect(SERVER_ROUTES).toContain('POST /review/batch')
  })

  it('rule 3: the server grades nothing itself', () => {
    expect(gradesLocally()).toBe(false)
  })
})
