/**
 * Slice S6-AK, the operator console's read-only areas and break-glass panel (WS-2 and OPS-1,
 * spec 15.13, spec 15.18, spec 27.18).
 *
 * Kept in its own lane file so the generated aggregators stay untouched until the section applies
 * them once: `node scripts/gen-lane-catalogs.mjs` picks this file up by name.
 */
export const en: Record<string, string> = {
  's6ak.areas.title': 'Operator areas',
  's6ak.areas.intro':
    'Read-only readings of the platform rules: backups and restore drills, duplicating, offboarding, runbooks, sign-in history, retention, service keys, support limits and leak classes.',
  's6ak.areas.noSecrets':
    'No secret value, key or user content appears here. These areas carry rules and inventories, never values.',
  's6ak.areas.loadError': 'The operator areas could not be read.',
  's6ak.backups.title': 'Backups and restore drills',
  's6ak.backups.schedule': 'Schedule',
  's6ak.backups.lastSuccess': 'Last good backup',
  's6ak.backups.none': 'none recorded',
  's6ak.backups.drill': 'Restore drill',
  's6ak.duplicate.title': 'Duplicating a workspace',
  's6ak.duplicate.carried': 'Always carried',
  's6ak.duplicate.neverCarried': 'Never carried',
  's6ak.offboarding.title': 'Offboarding an organization',
  's6ak.runbooks.title': 'Runbooks and the job registry',
  's6ak.runbooks.coverage': 'Coverage',
  's6ak.runbooks.coverageValue':
    '{runbooks, plural, one {# runbook} other {# runbooks}} for {jobs, plural, one {# job} other {# jobs}}',
  's6ak.runbooks.ok': 'Every job has a runbook that matches the registry.',
  's6ak.signin.title': 'Sign-in history',
  's6ak.retention.title': 'Retention settings',
  's6ak.retention.kinds': 'Kinds',
  's6ak.retention.state': 'State',
  's6ak.retention.configured': 'every kind has a period',
  's6ak.retention.incomplete': 'some kinds have no period yet',
  's6ak.secrets.title': 'Service keys',
  's6ak.secrets.noValues':
    'The inventory lists what each key protects and where it lives. No key value can be read or shown here.',
  's6ak.secrets.missingRows': 'Inventory gaps',
  's6ak.secrets.coverageOk': 'none - every kind has a complete row',
  's6ak.secrets.rotation': 'Rotation procedure',
  's6ak.secrets.rehearsal': 'Rehearsal',
  's6ak.secrets.rehearsalDue': 'due - a rehearsal runs every {months} months',
  's6ak.secrets.rehearsalNotDue': 'not due',
  's6ak.support.title': 'Support session limits',
  's6ak.support.keyTables': 'Key tables support can read',
  's6ak.support.noKeys': 'none - support holds no key',
  's6ak.support.refusals': 'Documented refusals',
  's6ak.incidents.title': 'Leak classification',
  's6ak.incidents.isIncident': 'an incident',
  's6ak.incidents.workspaceEvent': 'a workspace event',
  's6ak.incidents.notice': 'people are told',
  's6ak.grants.title': 'Break-glass access',
  's6ak.grants.intro':
    'The narrow path when a customer needs help they cannot give themselves: one workspace, one stated reason, a time box, and a second person who approves. Read-only, and no secret is readable through it.',
  's6ak.grants.reason': 'Reason',
  's6ak.grants.chooseReason': 'Choose a reason',
  's6ak.grants.hours': 'Hours (at most {max})',
  's6ak.grants.approver': 'Approver',
  's6ak.grants.approverHint': 'A second person, never yourself',
  's6ak.grants.open': 'Open grant',
  's6ak.grants.opening': 'Opening…',
  's6ak.grants.opened': 'The grant is open and recorded.',
  's6ak.grants.refused': 'The grant was refused.',
  's6ak.grants.empty': 'No break-glass grant has been opened on this workspace.',
  's6ak.grants.used': 'used',
  's6ak.grants.unused': 'unused',
  's6ak.grants.approvedBy': 'approved by',
  's6ak.grants.expires': 'expires {at}',
  's6ak.grants.count':
    '{total, plural, one {# grant} other {# grants}} opened on this workspace.',
}
