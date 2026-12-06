/**
 * Message keys owned by the API key scopes lane (PAPI-003, D3). Add this lane's keys here, in both
 * locales, and nowhere else: no other lane edits this file, so parallel PRs never conflict on the
 * catalog. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 *
 * One key per scope in `SCOPE_CATALOG` (`core/publicapi/scopes.ts`): the create sheet renders
 * `t(descriptionKey)`, and before this lane existed the sheet showed the raw key
 * (`api.scope.page.read`) for every scope, because no catalog ever held one.
 */
export const en: Record<string, string> = {
}
