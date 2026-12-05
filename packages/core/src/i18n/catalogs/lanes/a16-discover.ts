/**
 * Message keys owned by lane a16 for settings discoverability (spec 16.72, DPT-001 to DPT-008).
 * Add this lane's keys here, in both locales, and nowhere else: no other lane edits this file, so
 * parallel PRs never conflict on the catalog. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'a11y.home.title': 'Accessibility settings',
  'a11y.home.intro': 'Every setting that changes how the app looks, moves, sounds or reads.',
  'a11y.home.search': 'Search settings',
  'a11y.home.resetGroup': 'Reset this group',
  'a11y.home.noMatch': 'No setting matches that word. Try a shorter word, or browse the groups.',
  'a11y.group.vision': 'Vision',
  'a11y.group.motion': 'Motion',
  'a11y.group.hearing': 'Hearing',
  'a11y.group.input': 'Input',
  'a11y.group.reading': 'Reading',
  'a11y.state.on': 'On',
  'a11y.state.off': 'Off',
  'a11y.state.choice': 'Chosen value',
  'a11y.state.value': 'Current value',
  'a11y.default': 'Default: {value}',
  'a11y.resetOne': 'Reset this setting',
  'a11y.follow.on': 'Following the system',
  'a11y.follow.off': 'Set here, not following the system',
  'a11y.follow.systemChanged': 'The system setting changed, and this setting follows it.',
  'a11y.summary.one': 'One setting changed. Undo for a few seconds.',
  'a11y.summary.many':
    '{count, plural, zero {no settings changed} one {# setting changed} two {# settings changed} few {# settings changed} many {# settings changed} other {# settings changed}}. Undo for a few seconds.',
  'a11y.summary.undo': 'Undo',
  'a11y.summary.expired': 'The undo window has passed.',
}
