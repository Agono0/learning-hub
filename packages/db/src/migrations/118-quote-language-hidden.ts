/**
 * 118, quote language and hidden flag (QTS-603, spec folder 34).
 *
 * `quotes.language` records the language of the quote text so a bilingual library can filter and
 * pick by language. `quotes.hidden` removes a quote from the daily and random picks without
 * deleting it, which is how a curated quote is retired (a delete would come back with the next
 * seed). Additive: existing rows become language 'en' and visible. Idempotent through addColumn.
 *
 * Number 118 was assigned to this change by the coordinator; numbers 064 to 117 are intentionally
 * unused here (ids only need to increase).
 */
import type { Migration } from './runner'

export const quoteLanguageHiddenMigration: Migration = {
  id: 118,
  name: 'quote-language-hidden',
  up(ctx) {
    ctx.addColumn('quotes', 'language', `TEXT NOT NULL DEFAULT 'en'`)
    ctx.addColumn('quotes', 'hidden', 'INTEGER NOT NULL DEFAULT 0')
  },
}
