/**
 * 466, a site in more than one language (lane 7, spec 14.121 MSL-001/002).
 *
 * Each published site page gains its one language, the counterpart page that
 * answers the same question in another language, and the owner's mark that a
 * page needs no translation at all. Additive and idempotent: an existing site
 * keeps every page, and an empty language reads as "not declared yet" rather
 * than as English.
 */
import type { Migration } from './runner'

export const sitePageLanguagesMigration: Migration = {
  id: 466,
  name: 'site-page-languages',
  up(ctx) {
    ctx.addColumn('site_pages', 'language', "TEXT NOT NULL DEFAULT ''")
    ctx.addColumn('site_pages', 'counterpart_page_id', 'TEXT')
    ctx.addColumn('site_pages', 'no_translation_needed', 'INTEGER NOT NULL DEFAULT 0')
    ctx.createIndex('site_pages_language_idx', 'site_pages', ['site_id', 'language'])
  },
}
