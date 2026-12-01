/**
 * 467, a site's declared languages (lane 7, spec 14.121 MSL-001).
 *
 * A site names the languages it publishes in and which one is primary. The
 * primary is the fallback a visitor gets for a page that exists only there.
 * Additive and idempotent: an existing site declares nothing and keeps reading
 * its single language from the theme, exactly as it did before.
 */
import type { Migration } from './runner'

export const siteLanguagesMigration: Migration = {
  id: 467,
  name: 'site-languages',
  up(ctx) {
    ctx.addColumn('sites', 'languages', "TEXT NOT NULL DEFAULT '[]'")
    ctx.addColumn('sites', 'primary_language', "TEXT NOT NULL DEFAULT ''")
  },
}
