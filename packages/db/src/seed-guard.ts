/**
 * A seed refuses a production database (spec 22.16, REL-1802 rules 6 and 8).
 *
 * The seed inserts curated rows and prints a count per table, which makes it a pleasant thing to run
 * and therefore a dangerous thing to run in the wrong place. This guard reads the environment and
 * the database path and refuses before the first write. The refusal names the guard and the variable
 * that overrides it, so a person who really means it has one explicit thing to set rather than a
 * habit of ignoring a warning.
 *
 * The decision is a pure function, so it is tested without a database and without a real production
 * environment.
 */

/** The one variable that lets a seed run against a production target, and only with its exact value. */
export const SEED_PRODUCTION_OVERRIDE = 'LH_ALLOW_PRODUCTION_SEED'
export const SEED_PRODUCTION_OVERRIDE_VALUE = 'yes-this-is-production'

export interface SeedTarget {
  /** The resolved database path the seed would write to. */
  readonly databasePath?: string
  /** NODE_ENV as the process sees it. */
  readonly nodeEnv?: string
  /** The value of SEED_PRODUCTION_OVERRIDE, if set. */
  readonly override?: string
}

export type SeedRefusal = 'production-environment' | 'production-database'

export interface SeedGuardResult {
  readonly allowed: boolean
  readonly refusal?: SeedRefusal
  /** A line the seed prints, naming the guard and the variable that overrides it. */
  readonly message: string
}

const PRODUCTION_PATH = /(^|[/\\_.-])(prod|production)([/\\_.-]|$)/i

export function seedGuard(target: SeedTarget): SeedGuardResult {
  const overrideIsExact = target.override === SEED_PRODUCTION_OVERRIDE_VALUE

  const environmentIsProduction = (target.nodeEnv ?? '').toLowerCase() === 'production'
  if (environmentIsProduction && !overrideIsExact) {
    return {
      allowed: false,
      refusal: 'production-environment',
      message: `[seed] refused by ${SEED_PRODUCTION_OVERRIDE}: NODE_ENV is production. Set ${SEED_PRODUCTION_OVERRIDE}=${SEED_PRODUCTION_OVERRIDE_VALUE} if you truly mean it.`,
    }
  }

  const pathIsProduction = PRODUCTION_PATH.test(target.databasePath ?? '')
  if (pathIsProduction && !overrideIsExact) {
    return {
      allowed: false,
      refusal: 'production-database',
      message: `[seed] refused by ${SEED_PRODUCTION_OVERRIDE}: the database path names a production target. Set ${SEED_PRODUCTION_OVERRIDE}=${SEED_PRODUCTION_OVERRIDE_VALUE} if you truly mean it.`,
    }
  }

  return { allowed: true, message: '[seed] target is not production' }
}
