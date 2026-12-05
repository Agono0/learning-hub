/**
 * Message keys owned by lane 11b for resetting a deck's settings (spec 10.101 RSD-001).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'l11b.reset.label': 'Reset to defaults',
  'l11b.reset.hint':
    'Puts every setting back to the default preset and lists what changes first. Cards, tags and notes are untouched.',
  'l11b.reset.changed':
    '{count, plural, =0 {Nothing differs from the defaults.} one {# setting will change.} other {# settings will change.}}',
  'l11b.reset.row': '{field}: {current} becomes {next}',
  'l11b.reset.undo': 'Undo the reset',
  'l11b.reset.undone': 'Back to the values you had before the reset.',
  'l11b.reset.same': 'This deck already matches the defaults, so there is nothing to reset.',
}
