/**
 * Message keys owned by L5c, roles, permissions and the audit trail (spec 11, PRM-040 to PRM-047).
 * Both locales, and nowhere else. Keys must be unique across the whole catalog.
 */
export const en: Record<string, string> = {
  'auditTrail.integrity.heading': 'Integrity',
  'auditTrail.integrity.never': 'The log has not been checked yet.',
  'auditTrail.integrity.ok':
    'Checked {n, plural, zero {no events} one {# event} two {# events} few {# events} many {# events} other {# events}} on {when}. No gaps or edits found.',
  'auditTrail.integrity.okCapped':
    'Checked the newest {n, plural, zero {no events} one {# event} two {# events} few {# events} many {# events} other {# events}} on {when}. No gaps or edits found. Older events were not checked.',
  'auditTrail.integrity.broken':
    'Checked on {when}: the chain is broken. Someone changed or removed an event.',
  'auditTrail.integrity.verify': 'Check integrity',
  'auditTrail.integrity.verifying': 'Checking',
  'auditTrail.integrity.note':
    'This shows whether events were changed or removed. It does not stop someone with access to the database file from rewriting the whole log.',
  'auditTrail.integrity.failed': 'The check could not run. Try again.',
  'auditTrail.retention.line': 'Events are kept for {days} days, then removed in whole blocks.',
  'auditTrail.retention.range': 'You can choose between {min} and {max} days.',
  'auditTrail.denials.banner':
    '{n, plural, zero {no refused attempts} one {# refused attempt} two {# refused attempts} few {# refused attempts} many {# refused attempts} other {# refused attempts}} to use {what} were recorded recently. Check who is asking.',
  'auditTrail.filters.heading': 'Saved filters',
  'auditTrail.filters.empty': 'No saved filters yet.',
  'auditTrail.filters.name': 'Name for this filter',
  'auditTrail.filters.save': 'Save current filter',
  'auditTrail.filters.apply': 'Use {name}',
  'auditTrail.filters.delete': 'Delete {name}',
  'auditTrail.filters.failed': 'The filter could not be saved.',
  'auditTrail.actor.principal': 'person',
  'auditTrail.actor.token': 'access key',
  'auditTrail.actor.system': 'system',
  'auditTrail.actor.job': 'scheduled job',
  'auditTrail.surface.label': 'via {surface}',
  'auditTrail.target.deleted': 'was: {title}',
}
