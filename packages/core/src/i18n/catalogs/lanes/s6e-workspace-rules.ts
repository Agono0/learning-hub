/**
 * Slice S6-E, workspace rules (WS-1): the suspension and deletion answers, the coarse member
 * activity marker, and the terms record on `/settings/admin`, plus the terms step on an invite link.
 *
 * Kept in its own lane file so the generated aggregators stay untouched until the section applies
 * them once: `node scripts/gen-lane-catalogs.mjs` picks this file up by name.
 */
export const en: Record<string, string> = {
  's6e.rules.state.title': 'Workspace state',
  's6e.rules.state.active': 'This workspace is active and accepts new work.',
  's6e.rules.state.suspended':
    'This workspace is suspended. It accepts no new work. Still working:',
  's6e.rules.state.legal-hold':
    'This workspace is under a legal hold. Deleting and retention are frozen. Still working:',
  's6e.rules.works.read': 'Reading and searching',
  's6e.rules.works.export': 'Exporting your own data',
  's6e.rules.works.invoices': 'Downloading invoices',
  's6e.rules.works.delete': 'Deleting your own content',
  's6e.rules.retentionPaused': 'Retention is paused while the hold is in force.',
  's6e.rules.suspend': 'Pause this workspace',
  's6e.rules.lift': 'Lift the pause',
  's6e.rules.suspend.hint':
    'Pausing stops new work only. Everyone can still read and export. Only a pause you asked for can be lifted here.',
  's6e.rules.refused': 'That was refused.',

  's6e.rules.deletion.title': 'Deletion',
  's6e.rules.deletion.none': 'No deletion is scheduled.',
  's6e.rules.deletion.scheduled':
    'A deletion is scheduled. Public pages answer "not found" to visitors until it is cancelled.',
  's6e.rules.surface.site': 'Site',
  's6e.rules.surface.form': 'Form',
  's6e.rules.surface.join-link': 'Join link',
  's6e.rules.surface.export-link': 'Export link',
  's6e.rules.surface.notFound': 'not found',

  's6e.rules.members.title': 'Last active',
  's6e.rules.members.definition':
    'The last day this member did anything in this workspace. It is rounded on purpose and never shows a study record.',
  's6e.rules.members.boundary': 'Group figures are shown only for groups of {count} or more.',
  's6e.rules.activity.today': 'Today',
  's6e.rules.activity.yesterday': 'Yesterday',
  's6e.rules.activity.days': '{count} days ago',
  's6e.rules.activity.weeks': '{count, plural, one {# week ago} other {# weeks ago}}',
  's6e.rules.activity.months': '{count, plural, one {# month ago} other {# months ago}}',
  's6e.rules.activity.hidden': 'Not shown to you',

  's6e.rules.terms.title': 'Workspace terms',
  's6e.rules.terms.none': 'No terms are set, so joining has no gate.',
  's6e.rules.terms.accepted': 'Version {version}: {accepted} of {total} members accepted it.',
  's6e.rules.terms.label': 'New terms text',
  's6e.rules.terms.hint':
    'Your own words, up to 20,000 characters. A new version asks new members only; earlier acceptances stay.',
  's6e.rules.terms.save': 'Save as a new version',
  's6e.rules.terms.limits':
    'The record shows who accepted which version, when and through which invitation. It does not show whether the text was fair, and it is not a signature.',

  's6e.invite.terms.title': 'Terms of this workspace',
  's6e.invite.terms.agree': 'I have read and accept these terms.',
  's6e.invite.terms.decline':
    'Not accepting means not joining. Nothing is kept from a join that did not happen.',
}
