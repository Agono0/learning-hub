/**
 * Config schema versioning for widgets (spec 06.06 DSG-504).
 *
 * A widget's config carries a `configVersion`, and a chain of one-step migrations carries an old
 * config up to the current version. Migration runs in memory on load and is written back on the
 * next save, never during a read. Unknown fields survive a round trip, a config from a newer app
 * renders unsupported instead of being guessed at, and a failing step keeps the original config.
 */
export type WidgetConfig = Record<string, unknown>

/** One step: version n to version n + 1. Pure, so it can run twice with the same result. */
export type ConfigMigration = (config: WidgetConfig) => WidgetConfig

export interface ConfigMigrationChain {
  widget: string
  /** The version this build writes. */
  current: number
  /** Keyed by the version the step migrates FROM. */
  migrations: Readonly<Record<number, ConfigMigration>>
}

export type ConfigMigrationCode =
  'newer_version' | 'missing_migration' | 'migration_failed' | 'bad_version'

export type ConfigMigrationResult =
  | {
      ok: true
      config: WidgetConfig
      /** The version after the chain ran. */
      version: number
      /** The version the config arrived with. */
      migratedFrom: number
      steps: number
    }
  | {
      ok: false
      code: ConfigMigrationCode
      /** The version the config arrived with. */
      version: number
      /** The version this build expects, so the error card can name both (rule 4). */
      expected: number
      message: string
    }

export const CONFIG_VERSION_FIELD = 'configVersion'

/** The config's version, defaulting to 1 for a config written before versioning (rule 1). */
export function configVersion(config: WidgetConfig): number {
  const value = config[CONFIG_VERSION_FIELD]
  if (value === undefined) return 1
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 ? value : 0
}

/**
 * Run the chain from the config's version up to the current one (rule 2). A newer config, a missing
 * step and a throwing step each fail with a code, and the caller keeps the original config.
 */
export function migrateConfig(
  chain: ConfigMigrationChain,
  config: WidgetConfig,
): ConfigMigrationResult {
  const from = configVersion(config)
  if (from === 0) {
    return {
      ok: false,
      code: 'bad_version',
      version: 0,
      expected: chain.current,
      message: `The config of "${chain.widget}" has no usable version.`,
    }
  }
  if (from > chain.current) {
    return {
      ok: false,
      code: 'newer_version',
      version: from,
      expected: chain.current,
      message: `This config was saved by a newer version of "${chain.widget}".`,
    }
  }
  let working: WidgetConfig = { ...config }
  let steps = 0
  for (let version = from; version < chain.current; version += 1) {
    const step = chain.migrations[version]
    if (!step) {
      return {
        ok: false,
        code: 'missing_migration',
        version: from,
        expected: chain.current,
        message: `"${chain.widget}" has no migration from version ${version}.`,
      }
    }
    try {
      // Unknown fields stay because the step spreads what it was given (rule 3).
      working = { ...step({ ...working }), [CONFIG_VERSION_FIELD]: version + 1 }
      steps += 1
    } catch (error) {
      return {
        ok: false,
        code: 'migration_failed',
        version: from,
        expected: chain.current,
        message: `Migrating "${chain.widget}" from version ${version} failed: ${
          error instanceof Error ? error.message : 'unknown error'
        }`,
      }
    }
  }
  return { ok: true, config: working, version: chain.current, migratedFrom: from, steps }
}

/** Rule 7: removing a field is an explicit step, never a silent ignore. */
export function dropField(field: string): ConfigMigration {
  return (config) => {
    const next = { ...config }
    delete next[field]
    return next
  }
}

/** Rule 1: every version below the current one needs a step; returns the gaps for a test to assert. */
export function missingSteps(chain: ConfigMigrationChain): number[] {
  const gaps: number[] = []
  for (let version = 1; version < chain.current; version += 1) {
    if (!chain.migrations[version]) gaps.push(version)
  }
  return gaps
}
