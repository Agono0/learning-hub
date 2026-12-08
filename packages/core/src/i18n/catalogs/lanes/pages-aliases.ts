/**
 * English for src/components/pages/aliases-strings.ts. Keys are prefixed `aliases.`; the module that paints them
 * (`apps/web/src/components/pages/aliases-strings.ts`) strips the prefix, so the names after the dot are that screen's own.
 */
export const en: Record<string, string> = {
  'aliases.title': 'Other names for this page',
  'aliases.subtitle': 'Type one inside [[ ]] on any page and it opens this page. A page takes up to 20 other names.',
  'aliases.loading': 'Loading the other names',
  'aliases.failed': 'That did not go through. Try again.',
  'aliases.refreshFailed': 'Saved, but the list could not be refreshed.',
  'aliases.empty': 'No other names yet. Add the name you keep typing instead of the title.',
  'aliases.pickPage': 'Page',
  'aliases.pickPageHint': 'Choose the page you want to give another name.',
  'aliases.workspaceLabel': 'Workspace',
  'aliases.untitled': 'Untitled',
  'aliases.noPages': 'There are no pages in this workspace yet.',
  'aliases.placeholder': 'Another name, for example the yearly plan',
  'aliases.add': 'Add this name',
  'aliases.remove': 'Remove',
  'aliases.working': 'Saving',
  'aliases.limit': 'Up to {n} other names for one page.',
  'aliases.count': '{n} of {max} names',
  'aliases.added': 'The name was added.',
  'aliases.removed': 'The name was removed.',
  'aliases.pending': '{n} typed link(s) still use that name and have no page.',
  'aliases.keptLinks': 'Links already pointing at this page are untouched.',
  'aliases.hint': 'A name never changes the title, and removing one never breaks a link that was stored.',
  'aliases.refused.empty': 'Type a name first.',
  'aliases.refused.too-long': 'That name is longer than 120 characters.',
  'aliases.refused.too-many': 'This page already has 20 other names.',
  'aliases.refused.title-clash': 'That is another page\u2019s title: {title}.',
  'aliases.refused.alias-clash': 'Another page already answers to that name: {title}.',
  'aliases.refused.duplicate': 'This page already has that name.',
}
