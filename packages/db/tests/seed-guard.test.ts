import { describe, expect, it } from 'vitest'

import {
  SEED_PRODUCTION_OVERRIDE,
  SEED_PRODUCTION_OVERRIDE_VALUE,
  seedGuard,
} from '../src/seed-guard'

describe('REL-1802 a seed refuses a production target', () => {
  it('allows a development database', () => {
    const result = seedGuard({ databasePath: '/tmp/lh-dev.db', nodeEnv: 'development' })
    expect(result.allowed).toBe(true)
    expect(result.refusal).toBeUndefined()
  })

  it('refuses when NODE_ENV is production and names the guard', () => {
    const result = seedGuard({ databasePath: '/tmp/lh-dev.db', nodeEnv: 'production' })
    expect(result.allowed).toBe(false)
    expect(result.refusal).toBe('production-environment')
    expect(result.message).toContain(SEED_PRODUCTION_OVERRIDE)
  })

  it('refuses a database path that names a production target', () => {
    const result = seedGuard({ databasePath: '/srv/data/lh-prod.db', nodeEnv: 'development' })
    expect(result.allowed).toBe(false)
    expect(result.refusal).toBe('production-database')
  })

  it('is not fooled by a path that only looks similar', () => {
    expect(seedGuard({ databasePath: '/tmp/lh-product-tour.db' }).allowed).toBe(true)
    expect(seedGuard({ databasePath: '/tmp/lh-development.db' }).allowed).toBe(true)
  })

  it('allows production only when the override has its exact value', () => {
    const target = { databasePath: '/srv/data/lh-prod.db', nodeEnv: 'production' }
    expect(seedGuard({ ...target, override: 'true' }).allowed).toBe(false)
    expect(seedGuard({ ...target, override: SEED_PRODUCTION_OVERRIDE_VALUE }).allowed).toBe(true)
  })

  it('allows a target with no path and no environment, as a test run has', () => {
    expect(seedGuard({}).allowed).toBe(true)
  })
})
