/**
 * Message keys owned by lane A4: the local graph filter bar (spec 05.47
 * KNW-602). Both locales live here and nowhere else; keys must be unique
 * across the whole catalog (tests/i18n-lanes.test.ts). Every label is a word,
 * never a glyph, so the bar reads the same in both directions.
 *
 * Reserved: no surface uses this lane yet, so the catalog carries no copy. `scaffold` says
 * so, and the registry test accepts an empty lane only when it does: an empty lane that lost
 * its keys is still a failure.
 */
export const scaffold = true

export const en: Record<string, string> = {
}
