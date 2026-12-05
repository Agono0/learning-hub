/**
 * Message keys owned by starting a focus session from a plan block (spec 08 file 27, AMB-2702) and
 * by the `?course=` subject link beside it. Add this lane's keys here, in both locales, and nowhere
 * else. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts). The floor note for
 * a block shorter than five minutes is `focus.plan.floor`, which already says it.
 */
export const en: Record<string, string> = {
  'focBlockStart.start': 'Start this block',
  'focBlockStart.startFor': 'Start a focus session for {label}',
  'focBlockStart.subject': 'Subject: {label}',
  'focBlockStart.loadFailed': 'That plan block could not be loaded. A plain session can start now.',
  'focBlockStart.outsideWindow':
    'This block was planned for another time. The session started now anyway.',
  'focBlockStart.secondSession.title':
    'A session already started on this block. Start another one on it?',
  'focBlockStart.secondSession.confirm': 'Start another',
}
