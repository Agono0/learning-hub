/**
 * Message keys owned by the API key scopes lane (PAPI-003, D3). Add this lane's keys here, in both
 * locales, and nowhere else: no other lane edits this file, so parallel PRs never conflict on the
 * catalog. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 *
 * One key per scope in `SCOPE_CATALOG` (`core/publicapi/scopes.ts`): the create sheet renders
 * `t(descriptionKey)`, and before this lane existed the sheet showed the raw key
 * (`api.scope.page.read`) for every scope, because no catalog ever held one.
 *
 * The English sentence is the scope's own `description`, copied verbatim rather than rewritten, so
 * the catalog and the API listing cannot drift into two wordings. The Arabic translates that same
 * sentence.
 */
export const en: Record<string, string> = {
  'api.scope.page.read': 'Read pages and their content',
  'api.scope.page.write': 'Create and edit pages',
  'api.scope.row.read': 'Read database rows',
  'api.scope.row.write': 'Create and edit database rows',
  'api.scope.deck.read': 'Read decks and cards',
  'api.scope.deck.write': 'Create and edit decks and cards',
  'api.scope.event.read': 'Read the event stream',
  'api.scope.form.read': 'Read forms and their responses',
  'api.scope.form.write': 'Create and edit forms',
  'api.scope.automation.read': 'Read automations, their runs and their drops',
  'api.scope.automation.write': 'Create, edit, run and pause automations',
  'api.scope.billing.read': 'Read invoices, billing records and plan usage',
  'api.scope.usage.read': 'Read plan usage and limits',
  'api.scope.exam.read': 'Read exam profiles, sittings and results',
  'api.scope.exam.write': 'Start, answer and submit exam sittings',
  'api.scope.ai.invoke': 'Run AI features and use your AI credit',
  'api.scope.webhooks.read': 'Read webhook endpoints, events and deliveries',
  'api.scope.webhooks.write': 'Create and update webhook endpoints',
  'api.scope.webhooks.secrets': 'Rotate webhook secrets',
  'api.scope.webhooks.deliver': 'Replay webhook deliveries and test inbound webhooks',
}
