/**
 * Message keys owned by lane 16.68 for maintaining accessibility (MNT-001 to MNT-008).
 * Add this lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole
 * catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'a16.maint.pr.keyboard': 'Every action is reachable from the keyboard',
  'a16.maint.pr.names': 'Every control has an accessible name',
  'a16.maint.pr.focus': 'Focus moves somewhere sensible and is visible',
  'a16.maint.pr.rtl': 'The change was read in Arabic, right to left',
  'a16.maint.pr.contrast': 'Text and controls meet the contrast rule',
  'a16.maint.pr.snapshots': 'Accessibility tree snapshots are updated and explained',
  'a16.maint.pr.specLink': 'The change names the spec entry it serves',
  'a16.maint.pr.screenshots': 'A screenshot is attached for a visual change',
  'a16.maint.libs.license': 'The licence is permissive and on the list',
  'a16.maint.libs.keyboard': 'Keyboard use was tested by hand',
  'a16.maint.libs.names': 'Accessible names were read out and are right',
  'a16.maint.libs.rtl': 'The component was rendered right to left',
  'a16.maint.libs.bundle': 'The bundle cost was measured',
  'a16.maint.libs.maintained': 'The library is maintained and its issues are answered',
  'a16.maint.libs.fallback': 'There is a written plan for replacing it',
  'a16.maint.dod.keyboard': 'Keyboard path works end to end',
  'a16.maint.dod.names': 'Names and roles are right',
  'a16.maint.dod.focus': 'Focus order and visibility are right',
  'a16.maint.dod.rtl': 'Arabic and right to left were checked',
  'a16.maint.dod.contrast': 'Contrast meets the rule',
  'a16.maint.dod.tests': 'Tests cover the new behaviour',
  'a16.maint.dod.docs': 'The component document is written',
  'a16.maint.dod.manual': 'A manual screen-reader pass was run',
  'shell.nav.triage': 'Highlight triage',
  'shell.nav.card-schedule': 'Card schedule',
}
