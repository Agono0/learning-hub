import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  DURABLE_OBJECT_EXPORTS,
  leaguesRouteOpen,
  PUBLISH_MAX_BYTES,
  publishBodyOverCap,
  safeTags,
} from '../src/platform-worker-routing'

const workerIndex = readFileSync(
  new URL('../../../apps/worker/src/index.ts', import.meta.url),
  'utf8',
)

describe('PLAT-1010 worker routing and publish bounds', () => {
  it('rule 1: the entry exports every Durable Object class', () => {
    expect(workerIndex).toContain(`export { ${DURABLE_OBJECT_EXPORTS.join(', ')} }`)
  })

  it('acceptance 1: with leagues disabled the route is closed even with a valid envelope', () => {
    expect(leaguesRouteOpen({ LEAGUE_ROOM: {} })).toBe(false)
    expect(leaguesRouteOpen({ LEAGUES_ENABLED: '1', LEAGUE_ROOM: {} })).toBe(false)
    expect(leaguesRouteOpen({ LEAGUES_ENABLED: 'true' })).toBe(false)
    expect(leaguesRouteOpen({ LEAGUES_ENABLED: 'true', LEAGUE_ROOM: {} })).toBe(true)
  })

  it('rule 3: the publish cap matches the entry and rejects before parsing', () => {
    expect(workerIndex).toContain("from '@learning-hub/core/platform-worker-routing/index'")
    expect(workerIndex).not.toContain('512 * 1024')
    expect(PUBLISH_MAX_BYTES).toBe(512 * 1024)
    expect(publishBodyOverCap(PUBLISH_MAX_BYTES)).toBe(false)
    expect(publishBodyOverCap(PUBLISH_MAX_BYTES + 1)).toBe(true)
  })

  it('acceptance 3: a malformed tags field publishes with zero tags', () => {
    expect(safeTags('not json')).toEqual([])
    expect(safeTags(undefined)).toEqual([])
    expect(safeTags({ tags: ['a'] })).toEqual([])
    expect(safeTags(['a', 2, null, 'b'])).toEqual(['a', 'b'])
    expect(safeTags('["x","y"]')).toEqual(['x', 'y'])
  })
})
