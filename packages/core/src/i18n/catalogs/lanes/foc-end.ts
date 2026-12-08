/**
 * Message keys owned by the end of a focus session (spec 08 files 16 and 29, AMB-1605 and
 * AMB-2900): the offer of the minutes a session did not use, and the line a restored session adds
 * when its scene is gone. Add this lane's keys here, in both locales, and nowhere else. Keys must
 * be unique across the whole catalog (tests/i18n-lanes.test.ts).
 *
 * The offer says what pressing does and that nothing starts otherwise. The restored line and the
 * untracked line already exist as `focus.wrapup.restored` and `focus.wrapup.untracked`.
 */
export const en: Record<string, string> = {
  'focEnd.offer.line':
    '{n, plural, =0 {None of the planned minutes are left} one {# of the planned minutes is left} other {# of the planned minutes are left}}.',
  'focEnd.offer.start': 'Start the remaining {n} min',
  'focEnd.offer.no': 'No',
  'focEnd.restore.sceneGone': 'That scene is no longer available. The default scene is playing.',
  'focEnd.report.aria': 'Max Focus session ended',
  'focEnd.report.dismiss.aria': 'Dismiss session report',
}


