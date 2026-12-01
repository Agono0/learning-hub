/**
 * Config schema versioning (spec 06.06 DSG-504): a chain of one-step migrations, unknown fields kept,
 * a newer config refused instead of guessed at, and a failing step leaving the original config alone.
 */
import { describe, expect, it } from 'vitest'
import {
  configVersion,
  CONFIG_VERSION_FIELD,
  dropField,
  migrateConfig,
  missingSteps,
  type ConfigMigrationChain,
} from '../src/designer/config-migrations'

const chain: ConfigMigrationChain = {
  widget: 'due-cards',
  current: 3,
  migrations: {
    1: (config) => ({ ...config, deck: config.deck ?? 'all' }),
    2: (config) => ({ ...config, limit: config.limit ?? 10 }),
  },
}

describe('the migration chain (DSG-504 rules 1, 2)', () => {
  it('carries an old config up to the current version and stamps it', () => {
    const result = migrateConfig(chain, { configVersion: 1, deck: 'bio' })
    expect(result).toMatchObject({ ok: true, version: 3, migratedFrom: 1, steps: 2 })
    if (result.ok) expect(result.config).toEqual({ configVersion: 3, deck: 'bio', limit: 10 })
  })

  it('does nothing to a config already at the current version', () => {
    const result = migrateConfig(chain, { configVersion: 3, deck: 'bio' })
    expect(result).toMatchObject({ ok: true, steps: 0, migratedFrom: 3 })
  })

  it('treats a config with no version as version 1', () => {
    expect(configVersion({ deck: 'bio' })).toBe(1)
    const result = migrateConfig(chain, { deck: 'bio' })
    expect(result).toMatchObject({ ok: true, steps: 2 })
  })
})

describe('refusals (DSG-504 rules 4, 5)', () => {
  it('refuses a config from a newer app and names both versions', () => {
    const result = migrateConfig(chain, { configVersion: 4 })
    expect(result).toMatchObject({ ok: false, code: 'newer_version', version: 4, expected: 3 })
    if (!result.ok) expect(result.message).toContain('newer version')
  })

  it('refuses a chain with a gap rather than skipping the step', () => {
    const gapped: ConfigMigrationChain = { widget: 'w', current: 3, migrations: { 2: (c) => c } }
    expect(migrateConfig(gapped, { configVersion: 1 })).toMatchObject({
      ok: false,
      code: 'missing_migration',
    })
    expect(missingSteps(gapped)).toEqual([1])
    expect(missingSteps(chain)).toEqual([])
  })

  it('keeps the original config when a step throws', () => {
    const broken: ConfigMigrationChain = {
      widget: 'w',
      current: 2,
      migrations: {
        1: () => {
          throw new Error('deck id missing')
        },
      },
    }
    const original = { configVersion: 1, deck: 'bio' }
    const result = migrateConfig(broken, original)
    expect(result).toMatchObject({ ok: false, code: 'migration_failed' })
    if (!result.ok) expect(result.message).toContain('deck id missing')
    expect(original).toEqual({ configVersion: 1, deck: 'bio' })
  })

  it('refuses a version that is not a positive integer', () => {
    expect(migrateConfig(chain, { configVersion: 0 })).toMatchObject({
      ok: false,
      code: 'bad_version',
    })
    expect(migrateConfig(chain, { configVersion: '2' })).toMatchObject({
      ok: false,
      code: 'bad_version',
    })
  })
})

describe('fields (DSG-504 rules 3, 7)', () => {
  it('keeps unknown fields through the whole chain', () => {
    const result = migrateConfig(chain, {
      configVersion: 1,
      deck: 'bio',
      future: { colour: 'red' },
    })
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.config.future).toEqual({ colour: 'red' })
  })

  it('removes a field only through an explicit step', () => {
    const removed = dropField('legacySpan')({ configVersion: 1, legacySpan: 'half', deck: 'bio' })
    expect(removed).toEqual({ configVersion: 1, deck: 'bio' })
  })

  it('stamps the version field name the spec stores', () => {
    expect(CONFIG_VERSION_FIELD).toBe('configVersion')
  })
})
