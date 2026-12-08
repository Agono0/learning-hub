/**
 * Message keys owned by section 6 slice A: the settings rows, the accessibility home and the
 * state shell (SET-1, SET-2). Keys are unique across the catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  's6a.row.started': 'Started at: {value}',
  's6a.row.atDefault': 'Still at its starting value.',
  's6a.row.reloadNote': 'Takes effect after a reload.',
  's6a.preview.text': 'The quick brown fox reads a little slower or faster.',
  's6a.preview.motion': 'Motion sample',
  's6a.preview.contrast': 'Contrast sample',
  's6a.shell.title': 'Settings changes',
  's6a.shell.changed': 'Changed: {label}',
  's6a.shell.accessibility': 'Open accessibility settings',
  's6a.restore.action': 'Restore every setting to its default',
  's6a.restore.title': 'Restore every setting?',
  's6a.restore.confirm': 'Restore now',
  's6a.restore.cancel': 'Cancel',
  's6a.restore.undone':
    '{count, plural, one {Restore undone, # setting is back} other {Restore undone, # settings are back}}',
  's6a.restore.nothing': 'Every setting is already at its default.',
  's6a.restore.listItem': '{label}: {from} to {to}',
  's6a.revert.title': 'Keep the change to {label}?',
  's6a.revert.body': 'It was applied. It goes back by itself if you do nothing.',
  's6a.revert.reverted': '{label} went back to its earlier value.',
  's6a.sync.lost':
    'Your change to {label} was replaced by a later change on {device}. It is now {state}.',
  's6a.sync.device.other': 'another device',
  's6a.sync.dismiss': 'Dismiss',
  's6a.home.empty': 'No settings in this group yet.',
  's6a.home.groupReset': 'Reset {group}',
  's6a.home.groupResetDone':
    '{count, plural, =0 {Nothing to reset in {group}} one {# setting in {group} reset} other {# settings in {group} reset}}',
  's6a.home.groupResetNothing':
    'Nothing to reset in {group}: every setting there is already at its default.',
  's6a.home.groupResetPlanTitle':
    '{count, plural, =0 {No setting will change} one {Reset will change # setting} other {Reset will change # settings}}',
  's6a.home.groupResetConfirm':
    '{count, plural, =0 {Reset} one {Reset # setting} other {Reset # settings}}',
  's6a.home.groupResetCancel': 'Cancel',
  's6a.quick.title': 'Quick access',
  's6a.quick.hint': 'The five controls you change while reading. Arrow keys move between them.',
  's6a.profiles.title': 'Profiles on this device',
  's6a.profiles.hint': 'A profile saves every setting as it is now and puts them back in one step.',
  's6a.profiles.name': 'Profile name',
  's6a.profiles.save': 'Save current settings as a profile',
  's6a.profiles.apply': 'Apply',
  's6a.profiles.export': 'Export',
  's6a.profiles.import': 'Import a profile',
  's6a.profiles.importPlaceholder': 'Paste an exported profile here',
  's6a.profiles.empty': 'No profiles saved on this device.',
  's6a.profiles.saved': 'Profile {name} saved.',
  's6a.profiles.applied':
    '{count, plural, =0 {{name} applied, nothing changed} one {{name} applied, # setting changed} other {{name} applied, # settings changed}}',
  's6a.profiles.error.profile_name_required': 'Give the profile a name.',
  's6a.profiles.error.profile_name_taken': 'A profile with that name already exists.',
  's6a.profiles.error.profile_invalid': 'That is not an exported profile.',
  's6a.profiles.error.profile_schema_mismatch':
    'That profile comes from another version and was not applied.',
}
