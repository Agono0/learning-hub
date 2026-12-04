/**
 * 642, drop `api_tokens` (section 4 slice S56).
 *
 * Migration 097 made a table of personal API tokens, a list/rotate/revoke API and a settings
 * screen. Nothing ever read a token to authenticate a request: `authenticateKey` reads `api_keys`
 * only. A token that authenticates nothing is worse than none, so the whole system is removed and
 * this drops the table on databases that already have it. `api_keys` is not touched.
 *
 * Idempotent: DROP ... IF EXISTS. Fresh databases never get the table, `schema.ts` no longer
 * declares it. Number 642 is above section 4's 640 and 641; see docs/migrations/reserved.md.
 */
import type { Migration } from './runner'

export const dropApiTokensMigration: Migration = {
  id: 642,
  name: 'drop-api-tokens',
  up(ctx) {
    ctx.raw.exec('DROP INDEX IF EXISTS "api_tokens_ws_idx";')
    ctx.raw.exec('DROP INDEX IF EXISTS "api_tokens_creator_idx";')
    ctx.raw.exec('DROP TABLE IF EXISTS "api_tokens";')
  },
}
